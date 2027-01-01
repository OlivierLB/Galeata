[English](../en/development.md) · [Français](../fr/development.md) · [Español](development.md) · [Português (Brasil)](../pt-BR/development.md) · [Deutsch](../de/development.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="développer-et-compiler"></a>

# Elaboración y compilación

Prerequisitos: Node.js 24+, Rust estable con Cargo, Git, ripgrep y las dependencias de Linux de Tauri 2. Bajo Ubuntu/Debian:

```sh
sudo apt-get update
sudo apt-get install build-essential pkg-config libwebkit2gtk-4.1-dev libgtk-3-dev libssl-dev libdbus-1-dev libayatana-appindicator3-dev librsvg2-dev ripgrep
```

Instala Rust desde su instalador oficial si es necesario, entonces:

```sh
git clone https://github.com/OlivierLB/Galeata.git
cd Galeata
npm ci
npm run doctor
npm run desktop
```

`npm run desktop` compila interfaz y puerta de entrada MCPEl lanzamiento de Tauri con Quick. Sin cuenta Galeata es necesario. Codex y Claude Code son opcionales: instalarlos y autenticarlos por separado para utilizar aquí.

```sh
npm run dev       # Aperçu navigateur, données d’exemple explicitement identifiées
npm run build     # Vérification TypeScript et compilation de l’interface
npm test          # Tests du domaine et de l’aperçu (Node 24)
npm run test:ui   # Parcours Playwright, après npx playwright install chromium
cargo test --locked --manifest-path src-tauri/Cargo.toml
npm run package  # Compilation et paquets Linux .deb / AppImage
```

<a id="macos-apple-silicon-développement"></a>

## macOS Apple Silicon (desarrollo)

Puerto de desarrollo en Apple Silicon solamente. Prerrequisitos: macOS 13 mínimo, herramientas Xcode, Homebrew, Node.js 24+, Rust estable, Git y ripgrep.

```sh
xcode-select --install
brew install node@24 ripgrep
export PATH="/opt/homebrew/opt/node@24/bin:$HOME/.cargo/bin:$PATH"
rustup target add aarch64-apple-darwin
npm ci
npm run doctor
npm run package -- --target aarch64-apple-darwin --bundles app
open src-tauri/target/aarch64-apple-darwin/release/bundle/macos/Galeata.app
```

Instalar y autenticar Codex y Claude Code por separado. Los binarios son buscados en el `PATH` y las ubicaciones habituales de las herramientas de usuario y Homebrew. Almacenamiento tokens : `Apple Keychain` Sólo.

El CI debe comprobar la aplicación y el puente `MCP` nativo`arm64`). En el M2, comienzan las pruebas desde Finder y Terminal. Compruebe el editor, Git, terminal, agentes, integración aislada y sesiones de resumición. Distribución pública, firma y notarización Apple: fuera del perímetro.

Los contadores de Linux GPU y la elección de renderización de software no están disponibles bajo macOS. Los medidores de proceso son parciales. Después de detener WKWebView, la recuperación requiere confirmación antes de detener las actividades y volver a cargar la interfaz.

<a id="cycle-de-publication"></a>

## Ciclo de publicación

El ciclo es aplicado por `branch-policy.yml`, según las decisiones de [PR #66](https://github.com/OlivierLB/Galeata/pull/66), [#68](https://github.com/OlivierLB/Galeata/pull/68) y [#69](https://github.com/OlivierLB/Galeata/pull/69). La presencia de la etiqueta define la versión, incluso si los binarios aún no se publican.

1. Antes de la primera etiqueta `vX.Y.Z`, objetivos de la RP `main`. The contributions then target the branch `release/X.Y.Z` versión más pequeña que la última etiqueta. El branches de esto branch preparación. Sólo esto branch de la repository funcionario `main`.
2. Integrar todas las contribuciones previstas en branch preparación, incluidos los resultados de copias privadas a través del piloto de la misión. Alinear la versión en `package.json`, la raíz de `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` y la entrada de la solicitud `src-tauri/Cargo.lock`. La biblioteca interna mantiene su propio número de versión.
3. Regenerar los cuatro idiomas desde `docs/fr/`, y luego realizar el `CLAUDE.md`, incluyendo la instalación local. Preparación Open PR para `main` con el modelo del repository y espere hasta que pasen los controles necesarios. Las protecciones incluyen: `frontend`, `native` y `branch-policy` No los pasees.
4. Incorpore este PR, luego compruebe que commit para ser publicado está en `main`contiene todas las contribuciones previstas y la versión esperada. Crear y push etiqueta `vX.Y.Z` on commit integrado, nunca en una copia privada o estado incompleto. No mueva una etiqueta existente.
5. Flujo de trabajo `release.yml` cheques versión y membresía a `main`, construyó la AppImage y el `.deb` en Ubuntu 22.04, luego probar la instalación y comenzar en Ubuntu 22.04 y 24.04. El relé de choque debe configurarse para una publicación de etiquetas. Después de estos cheques, publica los paquetes, `VERSION`, `SHA256SUMS` y certificados de procedencia. Compruebe el éxito del flujo de trabajo y los cuatro archivos de lanzamiento; crear la etiqueta por sí sola no prueba una publicación exitosa.
6. Flujo de trabajo `release-branch-cleanup.yml` eliminar el branch correspondiente a la etiqueta sólo si todo commits se guardan en la etiqueta y si esta etiqueta pertenece a `main`Se niega a branch modificado durante la verificación. La eliminación se activa por etiqueta, independientemente del éxito de la publicación; en caso de fracaso, mantenga la etiqueta y diagnostice el flujo de trabajo antes de reiniciar.
7. Para el próximo ciclo, seleccione explícitamente la siguiente versión, cree su branch de preparación desde `main` y actualizar los cuatro `.github/dependabot.yml` a esto branch por un PR. El siguiente número no se deduce automáticamente. Consultar nuevas contribuciones y actualizaciones de dependencias.

La repetición sin publicación es posible con `gh workflow run release.yml --ref release/X.Y.Z` : Recopilación y pruebas de arranque funcionan, sin crear Release. Después de la publicación, consulte también los flujos de trabajo del wiki y el sitio web público; vea [publicación guía](publication.md).

Arreglos de protocolo de agentes (`tests/fixtures/agents/*.jsonl`) se regeneran con el CLI instalado y autenticado. El script consume un poco de cuota, retiene los accesorios existentes excepto `--force` y elimina caminos personales, correos electrónicos, herramientas y configuración privada:

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` comprobar cómo CLI ver las herramientas MCP de la Galeata, con un servidor falso que registra llamadas, sin tocar la aplicación. Por ejemplo, si Codex llama a las herramientas sin solicitar permiso y sigue las instrucciones para mantener el plan:

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

La versión del navegador no puede acceder a archivos locales, ejecutar un terminal o conectar un servicio. Presenta la interfaz con un proyecto de ejemplo. Su plan de demostración se mantiene en el almacenamiento del navegador, independientemente de SQLite.

<a id="ressources-et-budgets-mémoire"></a>

## Recursos de memoria y presupuestos

El botón Recursos en la barra de estado abre el seguimiento RAM, CPU y GPU. La medida se refiere al proceso Galeata y sus descendientes actuales, incluyendo WebKit, agentes, terminales y servidores de idiomas. Se actualiza cada dos segundos durante la pantalla del panel y luego se suspende cuando la ventana está oculta o el panel cerrado. La historia gráfica conserva un máximo de 30 mediciones.

RAM es la suma de los Memoranda Residente RSS: páginas compartidas se pueden contar varias veces. La CPU se calcula por diferencia de metros Linux, con 100% para un núcleo; la primera medida no está disponible. La tabla muestra no más de cien procesos, ordenados por RAM. Los procesos separados y los que se convierten en niños de otro proceso ya no forman parte del perímetro.

Las mediciones de GPU utilizan metros DRM disponibles en archivos Linux `fdinfo`. Descriptores duplicados del mismo cliente y periférico son deduplicados. La actividad es una suma de los tiempos del motor GPU y puede superar el 100%; no representa un porcentaje general de ocupación del mapa. VRAM puede ser parcial y algunos pilotos no publican medidores compatibles. Un valor no disponible se muestra explícitamente, nunca reemplazado por cero. No se activa ningún control externo o instalación piloto.

Cada conversación apunta un presupuesto de doscientos artículos o cuatro Mio estimado en memoria. Los artículos terminados anteriores se registran en SQLite antes de su remoción, después se puede buscar en páginas de cincuenta artículos. Se mantienen mensajes continuos, instrumentos activos y solicitudes de procesamiento; Por consiguiente, este presupuesto es flexible. Un fallo de almacenamiento mantiene los originales en memoria y muestra una advertencia. Una página histórica reemplaza al anterior para limitar la memoria de consulta. El caché local puede contener texto e imágenes; cerrar explícitamente una conversación elimina su caché después de los escritos actuales. Los archivos dejados por una parada de aplicación permanecen en su base local.

Cada terminal permite un máximo de 64 Kio de salida en tránsito a xterm. Los bytes se pagan después del procesamiento, luego la lectura nativa reanuda: un comando chatty puede disminuir en lugar de acumular su salida en la memoria. Las terminales permanecen activas en pestañas ocultas; el cursor deja de parpadear. Las vistas de conversaciones ocultas deja de recibir actualizaciones visuales, sin interrumpir agentes o colas de mensajes.

El mismo panel le permite elegir el renderizado automático, hardware o software. La renderización de software puede aumentar el costo de la CPU. Los ajustes de Skia se aplican al inicio: siga el mensaje para reiniciar Galeata. El modo automático conserva el plegado de software aceptado al recuperarse después de estrellarse. Estos límites no constituyen una medida de ganancia RAM o GPU en un controlador dado; compare los mismos escenarios antes y después de la modificación.

<a id="parcours-des-missions"></a>

## Visitas sobre el terreno

El [Guía de misión](missions.md) describe el curso actual, la declaración final del piloto, la integración automática, los conflictos y la recuperación limitada. Un secuencial por intérprete de conversación está disponible. Los resultados históricos de las pruebas anteriores no prueban solo esta ruta instalada; los controles reportados por un agente permanecen `agent_reported`.
