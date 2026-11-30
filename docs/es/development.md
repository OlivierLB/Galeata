[English](../en/development.md) · [Français](../fr/development.md) · [Español](development.md) · [Português (Brasil)](../pt-BR/development.md) · [Deutsch](../de/development.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="développer-et-compiler"></a>

# Elaboración y compilación

Prerrequisitos: Node.js 24+, Rust estable con Cargo, Git, ripgrep y las dependencias de Linux de Tauri 2. Bajo Ubuntu/Debian:

```sh
sudo apt-get update
sudo apt-get install build-essential pkg-config libwebkit2gtk-4.1-dev libgtk-3-dev libssl-dev libdbus-1-dev libayatana-appindicator3-dev librsvg2-dev ripgrep
```

Instala Rust de su instalador oficial si es necesario, entonces:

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

Versión de publicación: align `version` dentro `package.json`, `src-tauri/tauri.conf.json` y `src-tauri/Cargo.toml`Entonces push una etiqueta `vX.Y.Z`. Flujo de trabajo `release.yml` construye la AppImage y la `.deb` en Ubuntu 22.04, teste `install.sh` y el inicio de la aplicación en contenedores Ubuntu 22.04 y 24.04 en blancos, luego publicar el lanzamiento. Mano a mano (`gh workflow run release.yml`Lo hace todo menos publicarlo.

Arreglos de protocolo de agentes (`tests/fixtures/agents/*.jsonl`) se regeneran con el CLI instalado y autenticado. El script consume un poco de cuota, retiene los accesorios existentes excepto `--force` y elimina caminos personales, correos electrónicos, herramientas y configuración privada:

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` comprobar cómo CLI ver las herramientas MCP de la Galeata, con un servidor falso que registra llamadas, sin tocar la aplicación. Por ejemplo, si Codex llama a las herramientas sin solicitar permiso y sigue las instrucciones para mantener el plan:

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

La versión del navegador no puede acceder a archivos locales, ejecutar un terminal o conectar un servicio. Presenta la interfaz con un proyecto de ejemplo. Su plan de demostración se mantiene en el almacenamiento del navegador, independientemente de SQLite.
