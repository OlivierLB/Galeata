[English](../en/development.md) · [Français](../fr/development.md) · [Español](development.md) · [Português (Brasil)](../pt-BR/development.md) · [Deutsch](../de/development.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="développer-et-compiler"></a>

# Desarrollo y compilación

Requisitos: Node.js 24+, Rust estable con Cargo, Git, ripgrep y las dependencias Linux de Tauri 2. En Ubuntu/Debian:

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

`npm run desktop` compila la interfaz y el puente de MCP, y después inicia Tauri con Vite. No se requiere una cuenta de Galeata . Codex y Claude Code son opcionales: instálalos y autentícate por separado para utilizarlos aquí.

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

Versión de desarrollo exclusiva para Apple Silicon. Requiere macOS 13 o posterior, las herramientas de línea de comandos de Xcode, Homebrew, Node.js 24+, Rust estable, Git y ripgrep.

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

Instala y autentica Codex y Claude Code por separado. Galeata busca sus ejecutables en el `PATH` y en las ubicaciones habituales de herramientas del usuario y Homebrew. Los tokens solo se guardan en el llavero del sistema (`Apple Keychain`).

La CI debe verificar que la aplicación y el puente `MCP` sean nativos para `arm64`. En el M2, prueba el inicio desde Finder y Terminal. Verifica el editor, Git, el terminal, los agentes, la integración aislada y la reanudación de sesiones. La distribución pública, la firma de código y la notarización de Apple quedan fuera del alcance.

Los contadores de GPU de Linux y la selección de renderizado por software no están disponibles en macOS. Los contadores de procesos son parciales. Si WKWebView se detiene, la recuperación requiere confirmar antes de detener actividades y recargar la interfaz.

<a id="cycle-de-publication"></a>

## Ciclo de publicación

El ciclo de publicación se aplica mediante `branch-policy.yml`, conforme a [PR #66](https://github.com/OlivierLB/Galeata/pull/66), [#68](https://github.com/OlivierLB/Galeata/pull/68) y [#69](https://github.com/OlivierLB/Galeata/pull/69). La etiqueta define la versión, aunque aún no se hayan publicado los binarios.

1. Antes de la primera etiqueta `vX.Y.Z`, las PR se dirigen a `main`. Después, las contribuciones se dirigen a la branch `release/X.Y.Z` con la versión más baja superior a la última etiqueta. Las branches de desarrollo parten de esa branch de preparación de la versión. Solo esta branch de la repositorio del proyecto oficial puede dirigirse a `main`.
2. Fusiona todas las contribuciones previstas en la branch de preparación de la versión, incluidos los resultados de copias privadas integrados por el piloto de la misión. Alinea la versión en `package.json`, la raíz de `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` y la entrada de la aplicación en `src-tauri/Cargo.lock`. La biblioteca interna mantiene su propio número de versión.
3. Regenera los cuatro idiomas a partir de `docs/fr/`y ejecuta las comprobaciones de `CLAUDE.md`, incluida la instalación local. Abre la PR de preparación de la versión dirigida a `main` con la plantilla de repositorio y espera a que se superen las comprobaciones obligatorias. Las protecciones de ramas incluyen `frontend`, `native` y `branch-policy` ; no las eludas.
4. Fusiona esa PR y comprueba que la commit para ser publicado está en `main`, contiene todas las contribuciones previstas y tiene la versión esperada. Crea y push la etiqueta `vX.Y.Z` en ese commit tras la integración, nunca en una copia privada o en un estado incompleto. No muevas una etiqueta existente.
5. El flujo de trabajo `release.yml` comprueba la versión y que el commit pertenece a `main`, compila la AppImage y el `.deb` en Ubuntu 22.04 y, después, prueba la instalación y el inicio en Ubuntu 22.04 y 24.04. El relé de informes de fallos debe estar configurado para publicar mediante etiquetas. Tras las comprobaciones, el flujo de trabajo publica los paquetes, `VERSION`, `SHA256SUMS` y las certificaciones de procedencia. Comprueba que el flujo de trabajo se completó correctamente y que existen los cuatro archivos de la versión. Una etiqueta por sí sola no demuestra una publicación correcta.
6. El flujo de trabajo `release-branch-cleanup.yml` elimina la branch correspondiente a la etiqueta sólo si todo commits se conservan en la etiqueta y el commit pertenece a `main`etiquetado. Rechaza una branch modificada durante la comprobación. La etiqueta activa la eliminación, tanto si la publicación se completa como si no. Si falla la publicación, conserva la etiqueta y diagnostica el flujo de trabajo antes de reintentar.
7. Para el siguiente ciclo, elige explícitamente la siguiente versión y crea su branch de preparación de la versión a partir de `main` y actualiza los cuatro destinos en `.github/dependabot.yml` a esa branch mediante una PR. La siguiente versión no se deduce automáticamente. Comprueba los destinos de las nuevas contribuciones y de las actualizaciones de dependencias.

Es posible simular el proceso sin publicar mediante `gh workflow run release.yml --ref release/X.Y.Z` : las pruebas de compilación e inicio se ejecutan sin crear una versión. Después de publicar, comprueba también los flujos de trabajo del wiki y del sitio público; consulta [publicación guía](publication.md).

Datos de prueba del protocolo de agentes (`tests/fixtures/agents/*.jsonl`) se pueden regenerar con las CLI instaladas y autenticadas. El script consume parte de la cuota, conserva los datos de prueba existentes salvo que se invoque con `--force` y elimina rutas personales, direcciones de correo, herramientas y configuraciones privadas:

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` comprueba cómo las CLI ven las herramientas de MCP on Galeata, utilizando un servidor simulado que registra las llamadas sin interactuar con la aplicación. Por ejemplo, para averiguar si Codex llama a herramientas sin solicitar permiso y sigue la instrucción de mantenimiento del plan:

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

La versión de navegador no puede acceder a los archivos locales, ejecutar un terminal ni conectar servicios. Muestra la interfaz con un proyecto de ejemplo. Su plan de demostración se almacena en el navegador de forma independiente de SQLite.

<a id="ressources-et-budgets-mémoire"></a>

## Supervisión de recursos y presupuestos de memoria

El botón Recursos de la barra de estado abre la supervisión de RAM, CPU y GPU. Mide el proceso de Galeata y sus descendientes actuales, incluidos WebKit, agentes, terminales y servidores de lenguaje. Las mediciones se actualizan cada dos segundos mientras el panel está visible y se pausan si se oculta la ventana o se cierra el panel. El gráfico conserva hasta 30 mediciones.

La RAM es la suma del RSS (memoria residente); las páginas compartidas pueden contarse varias veces. El uso de CPU se calcula a partir de los cambios en los contadores de Linux; el 100 % corresponde a un núcleo. La primera lectura no está disponible. La tabla muestra hasta 100 procesos ordenados por RAM. Los procesos desvinculados o reasignados a otro proceso padre dejan de incluirse.

Las mediciones de GPU utilizan los contadores DRM disponibles en los archivos de Linux `fdinfo`. Los descriptores duplicados del mismo cliente y dispositivo se deduplican. La actividad es la suma del tiempo de los motores de GPU y puede superar el 100 %; no representa la utilización total de la GPU. Las lecturas de VRAM pueden ser parciales y algunos controladores no exponen contadores compatibles. Los valores no disponibles se indican explícitamente, nunca como cero. No se ejecutan comandos externos ni se instalan controladores.

Cada conversación tiene un objetivo de consumo de memoria de 200 elementos o 4 MiB estimados. Los elementos antiguos completados se almacenan en SQLite antes de retirarlos de la memoria, y quedan disponibles en páginas de 50 elementos. Se conservan los mensajes en curso, las herramientas activas y las solicitudes pendientes, por lo que este límite es flexible. Los fallos de almacenamiento conservan los originales en memoria y muestran un aviso. Cada página de historial sustituye a la anterior para limitar el uso de memoria. La caché local puede contener texto e imágenes. Cerrar explícitamente una conversación elimina su caché después de completar las escrituras pendientes. Los archivos de historial que quedan tras cerrar la aplicación permanecen en la base de datos local.

Cada terminal permite como máximo 64 KiB de salida pendiente hacia xterm. Los bytes se confirman después de procesarse y luego se reanudan las lecturas nativas: un comando con mucha salida puede ralentizarse en vez de acumularla en memoria. Los terminales permanecen activos en las pestañas ocultas; el cursor deja de parpadear. Las vistas de conversación ocultas dejan de recibir actualizaciones visuales sin interrumpir a los agentes ni las colas de mensajes.

El mismo panel permite elegir renderizado automático, por hardware o por software. El renderizado por software puede aumentar la carga de CPU. Los ajustes de Skia se aplican al iniciar; sigue el aviso para reiniciar Galeata. El modo automático conserva la alternativa de renderizado por software aceptada durante la recuperación de un fallo. Estos límites no son mediciones de ahorro de RAM o GPU para un controlador concreto. Compara situaciones idénticas antes y después del cambio.

<a id="parcours-des-missions"></a>

## Flujo de trabajo de las misiones

El [guía de misiones](missions.md) describe el flujo actual, la declaración explícita de finalización por el piloto, la integración automática, los conflictos y la recuperación limitada. Hay un único ejecutor secuencial por conversación. Los resultados históricos de pruebas anteriores no validan por sí solos este flujo en una aplicación instalada. Las comprobaciones declaradas por los agentes siguen siendo `agent_reported`.
