[English](../en/validation.md) · [Français](../fr/validation.md) · [Español](../es/validation.md) · [Português (Brasil)](validation.md) · [Deutsch](../de/validation.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="état-de-validation--galeata-010"></a>

# Estado de validação — Galeata 0.1.0

A [CI Linux da versão consolidada](https://github.com/OlivierLB/Galeata/actions/runs/45378956521) Consegui. Os resultados abaixo distinguem os controles automáticos dos demais testes interativos.

<a id="vérifications-réussies"></a>

## Controles bem sucedidos

Para nativos em Ubuntu 22.04 e interface em Ubuntu 24.04, com Node 24 e Rust estável:

- Verificação TypeScript e compilação rápida com dependências oficiais e Mônaco.
- **7 testes JavaScript** : domínio, limites de visualização, navegação em um buffer, conflitos de revisão e isolamento de mudanças de plano.
- **3 curso Crômio de dramaturgo** : exploração/pesquisa, fornecedores não disponíveis em visão geral, modificação e persistência do plano, paleta de teclado e painel dobrável.
- **10 Testes de rust** : persistência e atomicidade plano/evento, conflito de revisão, validação de plano, contenção de caminhos e vínculos simbólicos, conflito com modificação externa.
- Estes testes abrangem igualmente o transporte dos argumentos desconhecidos, o repository Git Temporário com o caminho e espaço Unicode, o staging, diferenças, desindexação e exclusão de uma pasta.
- Um teste verifica se um subprocesso que mantenha uma saída aberta não bloqueia indefinidamente um comando.
- **5 testes Python do instalador** : lançador, entrada de menu válida, argumentos Unicode e caminhos com espaços, reinstalação mantendo dados e recusa de pacotes incorretos.
- Clippy, compilação Linux otimizada e geração de pacotes Debian.
- Extração do pacote: Presença executável e Permissões de Galeata e sua ponte MCP ; execução de ponte real e resposta JSON-RPC indicando a ausência de IDE.

Os lockfiles npm e Cargo vêm desta execução. O código Rust foi formatado com ferrugmt antes de testar e depois reintegrado no repository. CI Agora usa dependências bloqueadas e controla o formato Rust.

<a id="vérifications-locales-complémentaires"></a>

## Auditorias locais adicionais

- 2026-11-30, extensões MCP : 27 ferramentas publicadas, com 102 testes Rust passados no total (101 na área de trabalho e um curso nativo adicional sob Xvfb/D-Bus), formatação e Clippy com avisos recusados. O caminho nativo exercita as 27 ferramentas através do socket real, incluindo as quatro consultas semânticas com um servidor LSP Fixture. Os testes também cobrem lotes plano sem escrita parcial, handoffs após mais de 100 eventos, isolamento de conversas e duas reservas concorrentes com um proprietário. Os outros três testes ignorados permanecem fora deste controle. Os testes 90 Node, 29 testes componentes e 76 cursos de dramaturgo passam, bem como TypeScript E depressa. O caminho de compartilhamento verifica a recusa padrão, a publicação de um buffer não registrado e a revogação. O primeiro conjunto de navegadores com seis trabalhadores teve dois atrasos de carregamento e uma colisão devido a um lançamento paralelo; a passagem completa isolada com dois trabalhadores tem sucesso sem falha. Esses resultados permanecem relatados pelo agente.

- 2026-11-30: formatação, Clippy com avisos rejeitados e 96 testes de espaço de trabalho Rust passados em Docker. O teste nativo adicional `native_mcp_socket_exercises_all_tools_and_access_boundaries` sucesso em Xvfb e D-Bus isolados: chamadas JSON-RPC para o soquete Unix real, efeitos das 14 ferramentas em um projeto Git e uma base SQLite Temporário, persistência, conflito de revisão sem evento adicionado, permissões de socket e recusa de operações ou rotas proibidas. Os outros três testes ignorados (servidores de linguagem real, recuperação WebKit nativo e medição de fluxo) não são realizados por este controle. Os nove testes dos links documentais e do gerador wiki têm sucesso. Esses resultados são relatados pelo agente, não constituindo uma verificação independente do M8ven.

- Tornou o Firefox sem cabeça até 1.500 × 950, inspecionado visualmente.
- Editor simplificado exibido explicitamente quando Mônaco não está disponível.
- Testes de nós e compilação de interface com ferramentas disponíveis localmente.
- Histórico e árvores Git locais sincronizadas com o commits controlando os seus SHA.
- 2026-11-24: 14 Python teste de instalação passe. A `.deb` foram construídos em Docker (Ubuntu 22.04) e verificados por `check-package.mjs`, em seguida, o AppImage foi instalado localmente com `install.sh`. `smoke-release.sh` passa em Ubuntu 22.04 e 24.04: instalação sem direitos de administrador, gateway MCP Embutido, resolução de biblioteca e aplicação manteve aberto 15 segundos sob tela virtual. Os containers fornecem as bibliotecas gráficas básicas de um desktop Linux; GTK, WebKit e FUSE não são pré-instalados.
- 2026-11-24: Biblioteca `galeata-agent-protocol` 31 Passagem dos testes de rust (sessões programadas) Claude Code 2.1.331 e Codex 0.172.0 capturado, transportado do fim ao fim com false CLI, desligamento do grupo de processo e falha inicial de uma volta Codex). Rustfmt, Clippy com avisos rejeitados e testes de espaço de trabalho completos passam por Docker. Ensaios JavaScript, compilação frontal validada e suíte Playwright, incluindo a conservação de rascunhos entre tabulações e visualização compartilhada; Claude currículo testado com uma pasta de configuração personalizada.

A rede de shell local não permitiu clonagem de Git ou acesso ao registro npm; as ferramentas de desenvolvimento Rust, Cargo e GTK/WebKitGTK não foram instaladas; bibliotecas necessárias para execução estão presentes. O conector GitHub publicou o código e verificou sua compilação em corredores Linux. A aplicação de escritório não foi, portanto, lançada interactivamente neste posto.

<a id="essais-restant-à-effectuer"></a>

## Testes ainda por realizar

- Caminho interativo nativo: abertura de pasta, edição, terminal, backup, fechamento com buffers modificados e restauração de tabulação.
- Lançamento e recuperação reais de Codex e Claude Code ; atualização do plano através da conexão MCP, vários agentes handoffs.
- Caixa de Serviço Secreto e Conexões de Contas GitHub/GitLab including tokens Acesso negado e indisponibilidade da rede.
- Carga a granel repositories, memória e orçamentos de início/pesquisa. Os valores do plano permanecem objetivos, não medidas obtidas.
- Lançamento interativo no Pop!_OS 22.04 e outras distribuições Linux; nenhum suporte ao macOS ou Windows anunciado para esta versão.
- Primeira passagem remota do fluxo de trabalho `release.yml` e publicação de GitHub Soltar. Os controles do AppImage foram executados localmente no Docker.

<a id="reproduire-les-contrôles"></a>

## Controles de reprodução

Em 2026-11-25, a escolha do modelo foi verificada sem solicitação de inferência: Claude Code retorna seu catálogo após a inicialização e confirma `set_model` ; Codex retorna seu catálogo via `model/list`Os testes de protocolo cobrem confirmação ou recusa lado Claude, lado paginação Codex, e transmissão do modelo escolhido para `turn/start`Os cursos de dramaturgo verificam as listas específicas de cada provedor e a retenção da escolha por conversação.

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

Os pré-requisitos do Linux são detalhados no README. O pacote está disponível em artefatos de fluxo de trabalho, sem constituir uma publicação de lançamento estável.


<a id="composants-react"></a>

### Reagir componentes

`npm run test:components` Executar Vitest com jsdom e Testing Library; esta suite também está incluída `npm test`.
`ChoicePicker` e `ChoiceGroup` são compartilhados entre modelos, modos e preferências.
Testes isolados cobrem seleção, condição desativada, fechamento, foco e navegação de teclado.
Os testes do dramaturgo mantêm as verificações de conexão com conversas, persistência e curso.
Um teste de componentes não substitui a validação visual nativa ou os caminhos de carreira.

<a id="parcours-des-missions"></a>

## Visitas de campo

A [guia de missão](missions.md) descreve o curso atual, a declaração final do piloto, integração automática, conflitos e recuperação limitada. Um performer sequencial por conversação está disponível. Os resultados históricos dos testes acima não provam apenas esta rota instalada; os controles comunicados por um agente permanecem `agent_reported`.


<a id="signaux-locaux-bilan-et-mémoire-projet"></a>

## Sinais locais, balanço e memória do projeto

A conversa exibe um sinal após três falhas explícitas de um comando da mesma redação entre os últimos 64 itens carregados com demanda atual, com reset para zero após uma mudança observada. Um sucesso reinicia o contador para zero. Após essas falhas, seis leituras ou pesquisas com a mesma redação e fim de saída também desencadeiam um sinal indicativo; uma mudança de arquivo observada retorna este contador para zero. Este sinal não demonstra falta de progresso profissional; Ele não detecta loops semânticos ou comandos respeitáveis. O mascaramento é local para a vista. Apenas uma solicitação diagnóstica limitada pode ser enviada a partir desta visão, em ação explícita e quando o agente estiver disponível. Não são impostas chamadas de modelos adicionais em tarefas normais.

O balanço opcional exibe apenas os comandos de teste, compilação ou controle reconhecidos na demanda atual com uma saída disponível. Não inclui a resposta do assistente ou os artefatos gerais do projeto. As saídas permanecem informadas pelo agente, sem verificação independente. Sem controle reconhecido, não é apresentado nenhum balanço. Nenhum estado de integração é deduzido.


A memória do projeto funciona em segundo plano. O botão Memória, à direita do balcão subagents, abre uma consulta somente para leitura e carrega notas na abertura. O piloto pode salvar uma decisão sustentável durante uma volta normal. Galeata selecciona até quatro notas relevantes e limita o seu tamanho total. As instruções repository e a procura actual continua a ser uma prioridade. As notas antigas permanecem armazenadas, com seu status inicial.

<a id="diagnostic-de-latence-des-missions"></a>

### Diagnóstico da Latência da Missão

A leitura de código mostra quatro varreduras durante a preparação (fonte inicial, duas cópias e fonte final) com hashing de conteúdo. Protegem a consistência diante de mudanças simultâneas. Eventos de texto incrementais são excluídos da persistência do tempo de execução. A vista da missão reúne notificações para 150 ms. Os únicos fragmentos de conteúdo incremental não mais desencadeiam a notificação de status, portanto não mais releitura do status associado; sua exibição permanece assegurada pelo fluxo de conversa. Começar e mudar o modelo aguarda confirmação do fornecedor, com prazos limitados. O catálogo já disponível de um intérprete reutilizado evita agora uma nova solicitação e a sua espera máxima de dois segundos. Um proxy Python de digitalização e hash nesta cópia (929 arquivos, 23,2 MB) deu 767, 292 e, em seguida, 81 ms, com efeito de cache de disco; ele não mede a preparação Rust ou latência completa. Nenhum ganho real no tempo ainda foi medido. As tarifas e a capacidade não provam a latência: uma política económica pode alterar o tempo total e deve ser avaliada em tarefas comparáveis. As passagens-piloto/execução e a duplicação de contexto continuam a ser custos possíveis, sem medidas comparativas. Controles de integração e permissões são mantidas.

A instalação local a partir de uma cópia privada sem metadados Git usa um ID `snapshot` calculado na pegada do pacote `.deb`Este identificador descreve o pacote construído e não pretende designar commit fonte.
