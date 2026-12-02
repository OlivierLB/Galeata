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

<a id="ressources-et-budgets-mémoire"></a>

## Recursos de memória e orçamentos

O botão Recursos na barra de status abre o rastreamento RAM, CPU e GPU. A medida diz respeito ao processo Galeata e seus descendentes atuais, incluindo WebKit, agentes, terminais e servidores de linguagem. É atualizado a cada dois segundos durante a exibição do painel e então suspenso quando a janela está escondida ou o painel fechado. O histórico gráfico mantém um máximo de 30 medições.

RAM é a soma do RSS Residente Memoranda: páginas compartilhadas podem ser contadas várias vezes. A CPU é calculada pela diferença de medidores Linux, com 100% para um núcleo; a primeira medida não está disponível. A tabela exibe não mais de cem processos, ordenados por RAM. Processos separados e aqueles que se tornam filhos de outro processo não fazem mais parte do perímetro.

Medições de GPU usam medidores DRM disponíveis em arquivos Linux `fdinfo`. Os descritores duplicados do mesmo cliente e periféricos são desduplicados. A atividade é uma soma de tempos de motor GPU e pode exceder 100%; não representa uma porcentagem global de ocupação do mapa. VRAM pode ser parcial e alguns pilotos não publicam medidores compatíveis. Um valor indisponível é mostrado explicitamente, nunca substituído por zero. Nenhum controle externo ou instalação do piloto é acionado.

Cada conversa visa um orçamento de duzentos itens ou quatro Mio estimado em memória. Os itens completados anteriores são registados em SQLite antes de sua remoção, então pesquisável em páginas de cinquenta itens. As mensagens em curso, as ferramentas activas e os pedidos a processar são conservados; Este orçamento é, portanto, flexível. Uma falha de armazenamento mantém os originais na memória e exibe um aviso. Uma página histórica substitui a anterior para limitar a memória de consulta. O cache local pode conter texto e imagens; explicitamente, fechar uma conversa apaga seu cache após os escritos atuais. Os arquivos deixados por uma parada de aplicação permanecem em sua base local.

Cada terminal permite um máximo de 64 Kio de saída em trânsito para xterm. Bytes são pagos após o processamento, em seguida, a leitura nativa retoma: um comando chatty pode desacelerar em vez de acumular sua saída na memória. Terminais permanecem ativos em abas ocultas; o cursor para de piscar. As visualizações de conversas ocultas deixam de receber atualizações visuais, sem interromper agentes ou filas de mensagens.

O mesmo painel permite que você escolha a renderização automática, hardware ou software. A renderização de software pode aumentar o custo da CPU. As configurações da Skia são aplicadas na inicialização: siga a mensagem para reiniciar Galeata. O modo automático retém a dobra de software aceito ao recuperar após bater. Esses limites não constituem uma medida de ganho de RAM ou GPU em um determinado driver; compare os mesmos cenários antes e depois da modificação.

<a id="parcours-des-missions"></a>

## Visitas de campo

A [guia de missão](missions.md) descreve o curso atual, a declaração final do piloto, integração automática, conflitos e recuperação limitada. Um performer sequencial por conversação está disponível. Os resultados históricos dos testes acima não provam apenas esta rota instalada; os controles comunicados por um agente permanecem `agent_reported`.
