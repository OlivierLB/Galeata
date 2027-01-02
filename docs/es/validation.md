[English](../en/validation.md) · [Français](../fr/validation.md) · [Español](validation.md) · [Português (Brasil)](../pt-BR/validation.md) · [Deutsch](../de/validation.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="état-de-validation--galeata-010"></a>

# Estado de validación — Galeata 0.1.0

El [CI ejecución en Linux de la versión consolidada](https://github.com/OlivierLB/Galeata/actions/runs/45378956521) finalizó correctamente. Los resultados siguientes distinguen las comprobaciones automatizadas de las pruebas interactivas aún pendientes.

<a id="vérifications-réussies"></a>

## Comprobaciones superadas

Para la aplicación nativa en Ubuntu 22.04 y la interfaz en Ubuntu 24.04, con Node 24 y Rust estable:

- Comprobación de tipos con TypeScript y compilación de Vite con dependencias oficiales y Monaco.
- **7 pruebas escritas en JavaScript** : lógica de dominio, limitaciones de la vista previa, navegación a un búfer, conflictos de revisión y aislamiento de las mutaciones del plan.
- **3 escenarios de Playwright en Chromium** : navegación y búsqueda, proveedores no disponibles en vista previa, edición y persistencia de planes, paleta de teclado y panel plegable.
- **10 pruebas de Rust** : persistencia y atomicidad de actualizaciones de planes y eventos, conflictos de revisión, validación de planes, confinamiento de rutas y enlaces simbólicos y conflictos con cambios externos.
- Estas pruebas también cubren el transporte mediante MCP, los argumentos desconocidos, un repositorio con Git, Unicode y espacios en la ruta, staging, diferencias, retirada de cambios del área de preparación y eliminación de directorios.
- Una prueba verifica que un subproceso que mantiene abierto un flujo de salida no pueda bloquear indefinidamente un comando.
- **5 pruebas Python del instalador** : lanzador, entrada de menú válida, argumentos Unicode y rutas con espacios, reinstalación que conserva los datos y rechazo de paquetes incorrectos.
- Clippy, compilación optimizada para Linux y creación de paquetes Debian.
- Extracción del paquete: presencia y permisos de ejecución de Galeata y su puente MCP ; ejecución real de la pasarela con una respuesta JSON-RPC que indica que el IDE no está en marcha.

Los archivos de bloqueo de npm y Cargo proceden de esta ejecución. Se aplicó rustfmt al código Rust antes de las pruebas y después se reintegró en el repositorio. La CI ahora usa dependencias fijadas y comprueba el formato de Rust.

<a id="vérifications-locales-complémentaires"></a>

## Comprobaciones locales adicionales

- 2026-11-30, extensiones MCP : 27 herramientas publicadas; 102 pruebas Rust superadas en total (101 pruebas del espacio de trabajo y un escenario nativo adicional bajo Xvfb/D-Bus), más comprobación de formato y Clippy sin permitir advertencias. El escenario nativo prueba las 27 herramientas a través del socket real, incluidas cuatro consultas semánticas con un LSP de prueba. Las pruebas también cubren los lotes atómicos de planes, transferencias tras más de 100 eventos, el aislamiento de conversaciones y dos reservas en competencia con un único propietario. Las otras tres pruebas ignoradas quedan fuera del alcance de esta comprobación. Se superaron las 90 pruebas de Node, 29 pruebas de componentes y 76 escenarios de Playwright, así como TypeScript y Vite. El escenario de uso compartido verifica la denegación por defecto, la publicación de un búfer sin guardar y la revocación. En la primera ejecución de pruebas de navegador con seis workers se produjeron dos tiempos de espera de carga y una colisión de trazas por un inicio paralelo; la ejecución completa aislada con dos workers finalizó sin fallos. Estos resultados han sido declarados por agentes.

- 2026-11-30: se superaron en Docker la comprobación de formato, Clippy sin permitir advertencias y 96 pruebas Rust del espacio de trabajo. La prueba nativa adicional `native_mcp_socket_exercises_all_tools_and_access_boundaries` se superó bajo Xvfb y D-Bus aislados: llamadas JSON-RPC por el socket Unix real, efectos de las 14 herramientas sobre un proyecto Git temporal y una base de datos SQLite , persistencia, conflicto de revisión sin añadir un evento, permisos del socket y rechazo de operaciones o rutas prohibidas. Las otras tres pruebas ignoradas (servidores de lenguaje reales, recuperación nativa de WebKit y medición de rendimiento) no forman parte de esta comprobación. Se superaron las nueve pruebas de enlaces de documentación y generador de wiki. Estos resultados fueron declarados por agentes, no verificados independientemente por M8ven.

- Renderizado de Firefox sin interfaz gráfica a 1 500 × 950, inspeccionado visualmente.
- El editor simplificado se muestra explícitamente cuando Mónaco no está disponible.
- Pruebas de Node y compilación de la interfaz con las herramientas disponibles localmente.
- Historial y árboles Git locales sincronizados con el commits publicado, con verificación de SHA.
- 2026-11-24: se superaron las 14 pruebas Python de instalación. El AppImage real y el `.deb` se crearon en Docker (Ubuntu 22.04) y fueron verificados por `check-package.mjs`, luego se instaló localmente el AppImage mediante `install.sh`. `smoke-release.sh` se superó en Ubuntu 22.04 y 24.04: instalación sin privilegios de administrador, pasarela MCP integrada, resolución de bibliotecas y aplicación abierta durante 15 segundos en una pantalla virtual. Los contenedores incluyen bibliotecas gráficas básicas del escritorio Linux; GTK, WebKit y FUSE no están preinstalados.
- 2026-11-24: biblioteca `galeata-agent-protocol` : se superaron 31 pruebas Rust (reproducción de sesiones capturadas de Claude Code 2.1.331 y Codex 0.172.0, transporte de extremo a extremo con un CLI, el cierre del grupo de procesos y el fallo al iniciar un turno en Codex). Rustfmt, Clippy con advertencias tratadas como errores y todas las pruebas del espacio de trabajo se superaron en Docker. Las pruebas escritas en JavaScript, la compilación de la interfaz y la suite de Playwright se superaron, incluida la conservación de borradores entre pestañas y la vista compartida. También se probó la reanudación de Claude con un directorio de configuración personalizado.

La red del shell local no permitía clonar Git ni acceder al registro npm. Rust, Cargo y las herramientas de desarrollo GTK/WebKitGTK no estaban instaladas; sí estaban presentes las bibliotecas de ejecución. El conector de GitHub permitió publicar el código y comprobar su compilación en runners Linux. Por tanto, la aplicación de escritorio no se inició interactivamente en este equipo.

<a id="essais-restant-à-effectuer"></a>

## Pruebas pendientes

- Escenario interactivo nativo: abrir una carpeta, editar, usar la terminal, guardar, cerrar con búferes modificados y restaurar pestañas.
- Inicio y reanudación reales de Codex y Claude Code ; actualización del plan mediante su conexión a través de MCP, varios agentes y transferencias.
- Almacén de credenciales Secret Service y conexiones de cuentas para GitHub/GitLab, incluidos tokens caducados, acceso denegado e interrupciones de red.
- Carga de trabajo con grandes repositorios, uso de memoria y presupuestos de inicio y búsqueda. Los valores planificados siguen siendo objetivos, no resultados medidos.
- Inicio interactivo en Pop!_OS 22.04 y otras distribuciones de Linux; en esta versión no se anuncia compatibilidad con macOS ni Windows.
- Primera ejecución remota del `release.yml` y publicación de una GitHub Release. Las comprobaciones de AppImage se ejecutaron localmente en Docker.

<a id="reproduire-les-contrôles"></a>

## Reproducir las comprobaciones

El 2026-11-25 se verificó la selección de modelos sin realizar solicitudes de inferencia: Claude Code devuelve su catálogo durante la inicialización y confirma `set_model` ; Codex devuelve su catálogo mediante `model/list`. Las pruebas del protocolo cubren la confirmación o el rechazo de Claude y la paginación de Codex, y transmitir el modelo seleccionado a `turn/start`. Los escenarios de Playwright verifican las listas específicas de cada proveedor y la conservación de la selección de cada conversación.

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

Los requisitos de Linux se detallan en el README. El paquete está disponible en los artefactos del flujo de trabajo; esto no constituye una versión estable.


<a id="composants-react"></a>

### Componentes de React

`npm run test:components` ejecuta Vitest con jsdom y Testing Library. Esta batería también se incluye en `npm test`.
`ChoicePicker` y `ChoiceGroup` se comparten entre modelos, modos y preferencias.
Las pruebas aisladas cubren la selección, el estado desactivado, el cierre, el foco y la navegación con teclado.
Las pruebas de Playwright mantienen las comprobaciones de conexiones de conversación, persistencia y flujos de trabajo.
Una prueba de componentes no sustituye la validación visual nativa ni los escenarios funcionales de extremo a extremo.

<a id="parcours-des-missions"></a>

## Flujo de trabajo de las misiones

El [guía de misiones](missions.md) describe el flujo actual, la declaración explícita de finalización por el piloto, la integración automática, los conflictos y la recuperación limitada. Hay un único ejecutor secuencial por conversación. Los resultados históricos de pruebas anteriores no validan por sí solos este flujo en una aplicación instalada. Las comprobaciones declaradas por los agentes siguen siendo `agent_reported`.


<a id="signaux-locaux-bilan-et-mémoire-projet"></a>

## Señales locales, resumen de verificación y memoria del proyecto

La conversación muestra una señal tras tres fallos explícitos de un comando con la misma etiqueta entre los últimos 64 elementos cargados de la solicitud actual; el contador se reinicia tras observar un cambio. Una ejecución correcta restablece el contador de ese comando. Después de estos fallos, seis lecturas o búsquedas con la misma etiqueta y el mismo final de salida también activan una señal indicativa; un cambio de archivo observado restablece ese contador. Esta señal no demuestra la falta de progreso funcional. No detecta bucles semánticos ni comandos renombrados. Descartarla solo afecta a la vista actual. Como máximo se puede enviar una solicitud de diagnóstico acotada desde esta vista, mediante una acción explícita y cuando el agente está disponible. Las tareas normales no requieren llamadas adicionales al modelo.

El resumen opcional muestra únicamente comandos de prueba, compilación o comprobación reconocidos en la solicitud actual y con salida disponible. No incluye ni la respuesta del asistente ni los artefactos globales del proyecto. La salida sigue siendo declarada por el agente, sin verificación independiente. Si no se reconoce ninguna comprobación, no se muestra ningún resumen. No se infiere ningún estado de integración.


La memoria del proyecto funciona en segundo plano. El botón de memoria, a la derecha del contador de subagentes, abre una vista de solo lectura y carga las notas al abrirla. El piloto puede registrar una decisión duradera durante un turno normal. Galeata selecciona hasta cuatro notas relevantes y limita su tamaño combinado. Las instrucciones de repositorio y la solicitud actual tienen prioridad. Las notas antiguas permanecen almacenadas con su estado original.

<a id="diagnostic-de-latence-des-missions"></a>

### Análisis de latencia de las misiones

La inspección del código muestra cuatro recorridos durante la preparación (origen inicial, dos copias y origen final), incluido el cálculo de las huellas del contenido. Preservan la coherencia pese a los cambios simultáneos. Los eventos de texto incrementales se excluyen de la persistencia del entorno de ejecución. La vista de misión agrupa las notificaciones durante 150 ms. Los fragmentos de contenido incrementales ya no generan por sí solos notificaciones de estado ni las lecturas de estado asociadas; siguen mostrándose en el flujo de conversación. Los inicios y cambios de modelo esperan confirmaciones del proveedor con tiempos máximos acotados. El catálogo disponible de un ejecutor reutilizado evita ahora otra solicitud y su espera máxima de dos segundos. Un recorrido y cálculo de huellas de esta copia en Python (929 archivos, 23,2 MB), como aproximación, tardó 767, 292 y 81 ms, con influencia de la caché de disco; no mide ni la preparación de Rust ni la latencia de extremo a extremo. Aún no se ha medido ningún ahorro real de tiempo. El precio y las capacidades no determinan la latencia: una política de costes puede modificar la duración total y debe evaluarse con tareas comparables. Los transferencias entre piloto y ejecutor y la duplicación del contexto siguen siendo costes posibles, sin mediciones comparativas aquí. Se conservan las comprobaciones de integración y los permisos.

La instalación local desde una copia privada sin metadatos Git utiliza un identificador `snapshot` calculado a partir de la huella del `.deb`. Este identificador describe el paquete compilado y no pretende identificar su commit .
