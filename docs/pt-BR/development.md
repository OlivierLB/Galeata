[English](../en/development.md) · [Français](../fr/development.md) · [Español](../es/development.md) · [Português (Brasil)](development.md) · [Deutsch](../de/development.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="développer-et-compiler"></a>

# Desenvolver e compilar

Pré-requisitos: Node.js 24+, Rust stable com Carga, Git, ripgrep e as dependências Linux do Tauri 2. Em Ubuntu/Debian:

```sh
sudo apt-get update
sudo apt-get install build-essential pkg-config libwebkit2gtk-4.1-dev libgtk-3-dev libssl-dev libdbus-1-dev libayatana-appindicator3-dev librsvg2-dev ripgrep
```

Instale Rust de seu instalador oficial, se necessário, então:

```sh
git clone https://github.com/OlivierLB/Galeata.git
cd Galeata
npm ci
npm run doctor
npm run desktop
```

`npm run desktop` compila interface e gateway MCPEm seguida, inicie Tauri com Quick. Nenhuma conta Galeata é necessário. Codex e Claude Code são opcionais: instalá-los e autenticá-los separadamente para usar aqui.

```sh
npm run dev       # Aperçu navigateur, données d’exemple explicitement identifiées
npm run build     # Vérification TypeScript et compilation de l’interface
npm test          # Tests du domaine et de l’aperçu (Node 24)
npm run test:ui   # Parcours Playwright, après npx playwright install chromium
cargo test --locked --manifest-path src-tauri/Cargo.toml
npm run package  # Compilation et paquets Linux .deb / AppImage
```

Publicar versão: alinhar `version` em `package.json`, `src-tauri/tauri.conf.json` e `src-tauri/Cargo.toml`, então push uma etiqueta `vX.Y.Z`Fluxo de trabalho `release.yml` construiu o AppImage e o `.deb` em Ubuntu 22.04, teste `install.sh` e o início da aplicação em recipientes Ubuntu 22.04 e 24.04 em branco, em seguida, publicar o lançamento. Lançada à mão (`gh workflow run release.yml`), ele faz tudo menos publicar.

Fixação de protocolos de agentes (`tests/fixtures/agents/*.jsonl`) são regenerados com o CLI instalado e autenticado. O script consome um pouco de quota, mantém os dispositivos existentes, exceto `--force` e remove caminhos pessoais, e-mails, ferramentas e configuração privada:

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` verificar como CLI ver as ferramentas MCP da Galeata, com um servidor falso que registra chamadas, sem tocar no aplicativo. Por exemplo, se Codex chama as ferramentas sem solicitar permissão e segue as instruções para manter o plano:

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

A versão do navegador não pode acessar arquivos locais, executar um terminal ou conectar um serviço. Apresenta a interface com um projeto de exemplo. Seu plano de demonstração é mantido no armazenamento do navegador, independentemente de SQLite.
