[English](../en/development.md) · [Français](../fr/development.md) · [Español](../es/development.md) · [Português (Brasil)](development.md) · [Deutsch](../de/development.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="développer-et-compiler"></a>

# Desenvolvimento e compilação

Pré-requisitos: Node.js 24+, Rust estável com Cargo, Git, ripgrep e dependências Linux do Tauri 2. No Ubuntu/Debian:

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

`npm run desktop` compila a interface e a ponte para MCP e inicia o Tauri com Vite. Nenhuma conta em Galeata é necessária. Codex e Claude Code são opcionais: instale e autentique separadamente para utilizá-los aqui.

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

Versão de desenvolvimento exclusiva para Apple Silicon. Requer macOS 13 ou posterior, ferramentas de linha de comando do Xcode, Homebrew, Node.js 24+, Rust estável, Git e ripgrep.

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

Instale e autentique Codex e Claude Code separadamente. Galeata encontra os executáveis no `PATH` e nos locais habituais das ferramentas do usuário e do Homebrew. Os tokens são armazenados apenas no chaveiro do sistema (`Apple Keychain`).

A CI deve verificar se o aplicativo e a ponte `MCP` sejam nativos para `arm64`. No M2, teste a abertura pelo Finder e Terminal. Verifique o editor, Git, terminal, agentes, integração isolada e retomada de sessões. Distribuição pública, assinatura de código e notarização da Apple estão fora do escopo.

Os contadores de GPU do Linux e a seleção de renderização por software não estão disponíveis no macOS. Os contadores de processos são parciais. Se WKWebView parar, a recuperação exige confirmação antes de interromper atividades e recarregar a interface.

<a id="cycle-de-publication"></a>

## Ciclo de publicação

O ciclo de publicação é imposto por `branch-policy.yml`, de acordo com [PR #66](https://github.com/OlivierLB/Galeata/pull/66), [#68](https://github.com/OlivierLB/Galeata/pull/68) e [#69](https://github.com/OlivierLB/Galeata/pull/69). A tag define a versão, mesmo que os binários ainda não estejam publicados.

1. Antes da primeira etiqueta `vX.Y.Z`, as PRs têm como destino `main`. Depois, as contribuições têm como destino a branch `release/X.Y.Z` com a menor versão superior à última tag. As branches de desenvolvimento partem dessa branch de preparação da versão. Somente essa branch da repositório do projeto oficial pode ter como destino `main`.
2. Mescle todas as contribuições planejadas na branch de preparação da versão, incluindo os resultados de cópias privadas integrados pelo piloto da missão. Alinhe a versão em `package.json`, a raiz de `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` e a entrada do aplicativo em `src-tauri/Cargo.lock`. A biblioteca interna mantém seu próprio número de versão.
3. Regenere os quatro idiomas a partir de `docs/fr/`e execute as verificações de `CLAUDE.md`, incluindo a instalação local. Abra a PR de preparação da versão para `main` usando o modelo do repositório e aguarde todas as verificações obrigatórias. As proteções de branch incluem `frontend`, `native` e `branch-policy` ; não as contorne.
4. Mescle essa PR e verifique se a commit a ser publicado está em `main`, inclui todas as contribuições planejadas e contém a versão esperada. Crie e push a tag `vX.Y.Z` nesse commit após a integração, nunca em uma cópia privada ou estado incompleto. Não mova uma tag existente.
5. O workflow `release.yml` verifica a versão e se o commit pertence a `main`, compila a AppImage e o `.deb` no Ubuntu 22.04 e testa a instalação e a inicialização no Ubuntu 22.04 e 24.04. O serviço de retransmissão de falhas deve estar configurado para publicação por tag. Após as verificações, o workflow publica os pacotes, `VERSION`, `SHA256SUMS` e as atestações de proveniência. Verifique se o workflow foi bem-sucedido e se os quatro arquivos da versão existem. Uma tag não comprova por si só uma publicação bem-sucedida.
6. O workflow `release-branch-cleanup.yml` remove a branch correspondente à etiqueta apenas se toda a sua commits são preservados na tag e no commit pertence a `main`. Rejeita uma branch modificada durante a verificação. A exclusão é acionada pela tag, independentemente do sucesso da publicação. Caso a publicação falhe, preserve a tag e diagnostique o workflow antes de tentar novamente.
7. Para o próximo ciclo, selecione explicitamente a próxima versão e crie sua branch de preparação a partir de `main` e atualize os quatro destinos em `.github/dependabot.yml` para essa branch por meio de uma PR. A próxima versão não é inferida automaticamente. Verifique os destinos das novas contribuições e atualizações de dependências.

Uma simulação sem publicação é possível com `gh workflow run release.yml --ref release/X.Y.Z` : a compilação e os testes de inicialização são executados sem criar uma versão. Após a publicação, verifique também os workflows do wiki e do site público; consulte o [guia de publicação](publication.md).

Fixtures do protocolo de agentes (`tests/fixtures/agents/*.jsonl`) podem ser regeneradas com as CLI instaladas e autenticadas. O script consome parte da cota, preserva fixtures existentes salvo se executado com `--force` e remove caminhos pessoais, endereços de e-mail, ferramentas e configurações privadas:

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` verifica como as CLI veem as ferramentas de MCP ligado Galeata, usando um servidor simulado que registra chamadas sem interagir com o aplicativo. Por exemplo, para determinar se Codex chama ferramentas sem solicitar permissão e segue a instrução de manutenção do plano:

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

A versão de navegador não pode acessar arquivos locais, executar um terminal nem conectar um serviço. Exibe a interface com um projeto de exemplo. Seu plano de demonstração fica armazenado no navegador, independentemente de SQLite.

<a id="ressources-et-budgets-mémoire"></a>

## Monitoramento de recursos e limites de memória

O botão Recursos na barra de status abre o monitoramento de RAM, CPU e GPU. Ele mede o processo que executa Galeata e seus descendentes atuais, incluindo WebKit, agentes, terminais e servidores de linguagem. As medições são atualizadas a cada dois segundos enquanto o painel está visível e pausam quando a janela fica oculta ou o painel é fechado. O gráfico mantém até 30 medições.

RAM é a soma do RSS (tamanho do conjunto residente); páginas compartilhadas podem ser contadas várias vezes. O uso de CPU é calculado a partir das variações dos contadores Linux, com 100% correspondendo a um núcleo. A primeira leitura não está disponível. A tabela exibe até 100 processos, ordenados por RAM. Processos desvinculados ou reatribuídos a outro processo deixam de ser incluídos.

As medições da GPU usam contadores DRM disponíveis nos arquivos Linux `fdinfo`. Descritores duplicados para o mesmo cliente e dispositivo são deduplicados. A atividade é a soma do tempo dos mecanismos da GPU e pode ultrapassar 100%; não representa a utilização global da GPU. Leituras de VRAM podem ser parciais e alguns drivers não expõem contadores compatíveis. Valores indisponíveis são indicados explicitamente, nunca como zero. Nenhum comando externo é executado nem driver instalado.

Cada conversa tem como objetivo um limite de memória de 200 itens ou 4 MiB estimados. Itens antigos e concluídos são armazenados em SQLite antes da remoção da memória e ficam disponíveis em páginas de 50 itens. Mensagens em andamento, ferramentas ativas e solicitações pendentes são mantidas; portanto, o limite é flexível. Falhas de armazenamento preservam os originais na memória e exibem um aviso. Uma página de histórico substitui a anterior para limitar o uso de memória. O cache local pode conter texto e imagens. Fechar explicitamente uma conversa exclui seu cache após concluir as gravações pendentes. Arquivos deixados pelo encerramento do aplicativo permanecem no banco local.

Cada terminal permite até 64 KiB de saída em trânsito para o xterm. Os bytes são confirmados após o processamento, e então as leituras nativas são retomadas: um comando muito verboso pode desacelerar em vez de acumular saída na memória. Terminais permanecem ativos em abas ocultas; o cursor deixa de piscar. Visualizações ocultas de conversas deixam de receber atualizações visuais sem interromper agentes nem filas de mensagens.

O mesmo painel oferece renderização automática, por hardware ou por software. A renderização por software pode aumentar a carga da CPU. As configurações de Skia são aplicadas na inicialização; siga a solicitação para reiniciar Galeata. O modo automático preserva o fallback por software aceito durante a recuperação de uma falha. Esses limites não são medições de economia de RAM ou GPU para um driver específico. Compare cenários idênticos antes e depois da alteração.

<a id="parcours-des-missions"></a>

## Fluxo de trabalho da missão

A [guia de missão](missions.md) descreve o fluxo atual, a conclusão explícita pelo piloto, a integração automática, os conflitos e a recuperação limitada. Há um executor sequencial por conversa. Os resultados históricos de testes acima, por si sós, não validam esse fluxo em um aplicativo instalado. As verificações relatadas pelos agentes permanecem `agent_reported`.
