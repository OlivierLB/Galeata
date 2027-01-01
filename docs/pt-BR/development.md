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

<a id="macos-apple-silicon-développement"></a>

## macOS Apple Silicon (desenvolvimento)

Porta de desenvolvimento apenas na Apple Silicon. Pré-requisitos: macOS 13 mínimo, Xcode ferramentas, Homebrew, Node.js 24+, Rust estável, Git e ripgrep.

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

Instalar e autenticar Codex e Claude Code separadamente. Os binários são pesquisados no `PATH` e as localizações habituais das ferramentas de usuário e Homebrew. Armazenamento de tokens : `Apple Keychain` Apenas.

A CI deve verificar a aplicação e a ponte `MCP` nativo (`arm64`). No M2, o teste começa a partir do Finder e Terminal. Verifique o editor, Git, terminal, agentes, integração isolada e sessões de retomada. Distribuição pública, assinatura e notação Apple: Fora do perímetro.

Os contadores de GPU Linux e a escolha da renderização de software não estão disponíveis no macOS. Os medidores de processo são parciais. Depois de parar o WKWebView, a recuperação requer confirmação antes de parar as atividades e recarregar a interface.

<a id="cycle-de-publication"></a>

## Ciclo de publicação

O ciclo é aplicado por `branch-policy.yml`, de acordo com as decisões de [PR #66](https://github.com/OlivierLB/Galeata/pull/66), [#68](https://github.com/OlivierLB/Galeata/pull/68) e [#69](https://github.com/OlivierLB/Galeata/pull/69). A presença da tag define a versão, mesmo que os binários ainda não sejam publicados.

1. Antes da primeira etiqueta `vX.Y.Z`, Objectivos PR `main`. As contribuições visam, em seguida, branch `release/X.Y.Z` versão menor maior que a última tag. A branches a partir disto branch preparação. Só isto. branch da repository oficial pode visar `main`.
2. Integrar todas as contribuições previstas no branch Preparação, incluindo os resultados de cópias privadas através do piloto da missão. Alinhar a versão `package.json`, a raiz de `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` e entrada do pedido em `src-tauri/Cargo.lock`. A biblioteca interna mantém seu próprio número de versão.
3. Regenerando as quatro línguas desde `docs/fr/`, e depois executar o `CLAUDE.md`, incluindo a instalação local. Abrir a preparação PR para `main` com o modelo da repository e aguarde até que os controles necessários sejam passados. As proteções incluem: `frontend`, `native` e `branch-policy` ; Não os contorne.
4. Mesclar este PR, em seguida, verificar que o commit a ser publicado está em `main`contém todas as contribuições esperadas e a versão esperada. Criar e push tag `vX.Y.Z` ligado commit integrado, nunca em uma cópia privada ou status incompleto. Não mover uma etiqueta existente.
5. Fluxo de trabalho `release.yml` Verifica a versão e a adesão a `main`, construiu o AppImage e o `.deb` em Ubuntu 22.04, em seguida, testar a instalação e começar em Ubuntu 22.04 e 24.04. O relé de falha deve ser configurado para uma publicação de etiquetas. Depois destas verificações, ele publica os pacotes, `VERSION`, `SHA256SUMS` e certificados de proveniência. Verifique o sucesso do fluxo de trabalho e os quatro arquivos Release; criar a tag sozinho não prova ser uma publicação bem sucedida.
6. Fluxo de trabalho `release-branch-cleanup.yml` remover a branch correspondente à etiqueta apenas se toda a sua commits são mantidos na etiqueta e se esta marca pertence a `main`Ele recusa um branch modificado durante a verificação. A exclusão é desencadeada pela tag, independentemente do sucesso da publicação; em caso de falha, mantenha a tag e diagnostice o fluxo de trabalho antes de reiniciar.
7. Para o próximo ciclo, escolha explicitamente a próxima versão, crie seu branch de preparação desde `main` e atualizar os quatro `.github/dependabot.yml` a isto branch por uma RP. O número seguinte não é automaticamente deduzido. Verifique novas contribuições e atualizações de dependências.

Repetição sem publicação é possível com `gh workflow run release.yml --ref release/X.Y.Z` : os testes de compilação e inicialização são executados, sem criar o Release. Após a publicação, verifique também os fluxos de trabalho do wiki e site público; veja [guia de publicação](publication.md).

Fixação de protocolos de agentes (`tests/fixtures/agents/*.jsonl`) são regenerados com o CLI instalado e autenticado. O script consome um pouco de quota, mantém os dispositivos existentes, exceto `--force` e remove caminhos pessoais, e-mails, ferramentas e configuração privada:

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` verificar como CLI ver as ferramentas MCP da Galeata, com um servidor falso que registra chamadas, sem tocar no aplicativo. Por exemplo, se Codex chama as ferramentas sem solicitar permissão e segue as instruções para manter o plano:

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

A versão do navegador não pode acessar arquivos locais, executar um terminal ou conectar um serviço. Apresenta a interface com um projeto de exemplo. Seu plano de demonstração é mantido no armazenamento do navegador, independentemente de SQLite.

<a id="ressources-et-budgets-mémoire"></a>

## Recursos de memória e orçamentos

O botão Recursos na barra de status abre o rastreamento RAM, CPU e GPU. A medida diz respeito ao processo Galeata e seus descendentes atuais, incluindo WebKit, agentes, terminais e servidores de linguagem. É atualizado a cada dois segundos durante a exibição do painel e então suspenso quando a janela está escondida ou o painel fechado. O histórico gráfico mantém um máximo de 30 medições.

RAM é a soma do RSS Residente Memoranda: páginas compartilhadas podem ser contadas várias vezes. A CPU é calculada pela diferença de medidores Linux, com 100% para um núcleo; a primeira medida não está disponível. A tabela exibe não mais de cem processos, ordenados por RAM. Processos separados e aqueles que se tornam filhos de outro processo não fazem mais parte do perímetro.

Medições de GPU usam medidores DRM disponíveis em arquivos Linux `fdinfo`. Os descritores duplicados do mesmo cliente e periféricos são desduplicados. A atividade é uma soma dos tempos do motor GPU e pode exceder 100%; não representa uma percentagem global de ocupação do mapa. VRAM pode ser parcial e alguns pilotos não publicam medidores compatíveis. Um valor indisponível é mostrado explicitamente, nunca substituído por zero. Nenhum controle externo ou instalação do piloto é acionado.

Cada conversa visa um orçamento de duzentos itens ou quatro Mio estimado em memória. Os itens completados anteriores são registados em SQLite antes de sua remoção, em seguida, pesquisável em páginas de cinquenta itens. As mensagens em curso, as ferramentas activas e os pedidos a processar são conservados; Este orçamento é, portanto, flexível. Uma falha de armazenamento mantém os originais na memória e exibe um aviso. Uma página histórica substitui a anterior para limitar a memória de consulta. O cache local pode conter texto e imagens; explicitamente, fechar uma conversa apaga seu cache após os escritos atuais. Os arquivos deixados por uma parada de aplicação permanecem em sua base local.

Cada terminal permite um máximo de 64 Kio de saída em trânsito para xterm. Bytes são pagos após o processamento, em seguida, a leitura nativa retoma: um comando chatty pode desacelerar em vez de acumular sua saída na memória. Terminais permanecem ativos em abas ocultas; o cursor para de piscar. As visualizações de conversas ocultas deixam de receber atualizações visuais, sem interromper agentes ou filas de mensagens.

O mesmo painel permite que você escolha a renderização automática, hardware ou software. A renderização de software pode aumentar o custo da CPU. As configurações da Skia são aplicadas na inicialização: siga a mensagem para reiniciar Galeata. O modo automático retém a dobra de software aceito ao recuperar após bater. Esses limites não constituem uma medida de ganho de RAM ou GPU em um determinado driver; compare os mesmos cenários antes e depois da modificação.

<a id="parcours-des-missions"></a>

## Visitas de campo

A [guia de missão](missions.md) descreve o curso atual, a declaração final do piloto, integração automática, conflitos e recuperação limitada. Um performer sequencial por conversação está disponível. Os resultados históricos dos testes acima não provam apenas esta rota instalada; os controles comunicados por um agente permanecem `agent_reported`.
