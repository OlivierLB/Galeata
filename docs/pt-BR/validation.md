[English](../en/validation.md) · [Français](../fr/validation.md) · [Español](../es/validation.md) · [Português (Brasil)](validation.md) · [Deutsch](../de/validation.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="état-de-validation--galeata-010"></a>

# Estado de validação — Galeata 0.1.0

A [CI execução no Linux para a versão consolidada](https://github.com/OlivierLB/Galeata/actions/runs/45378956521) foi bem-sucedida. Os resultados abaixo distinguem verificações automatizadas de testes interativos ainda a realizar.

<a id="vérifications-réussies"></a>

## Controles bem sucedidos

Para o aplicativo nativo no Ubuntu 22.04 e a interface no Ubuntu 24.04, usando Node 24 e Rust estável:

- Verificação de tipos usando TypeScript e compilação com Vite, com dependências oficiais e Monaco.
- **7 testes escritos em JavaScript** : lógica de domínio, limites da prévia, navegação para um buffer, conflitos de revisão e isolamento de alterações nos planos.
- **3 cenários Playwright no Chromium** : navegação/pesquisa, provedores indisponíveis na prévia, edição e persistência de planos, paleta de teclado e painel recolhível.
- **10 Testes de rust** : persistência e atomicidade de atualizações de planos e eventos, conflitos de revisão, validação do plano, confinamento de caminhos e links simbólicos e conflitos com alterações externas.
- Esses testes também cobrem o transporte por meio de MCP, argumentos desconhecidos, um repositório usando Git com Unicode e espaços no caminho, staging, diffs, remoção do stage e exclusão de diretórios.
- Um teste verifica que um subprocesso que mantém um fluxo de saída aberto não consegue bloquear indefinidamente um comando.
- **5 testes do instalador Python** : inicializador, entrada válida no menu, argumentos Unicode e caminhos com espaços, reinstalação preservando dados e rejeição de pacotes incorretos.
- Clippy, build otimizado para Linux e geração do pacote Debian.
- Extração do pacote: presença e permissões de execução de Galeata e sua ponte MCP ; execução real da ponte com uma resposta JSON-RPC indicando que o IDE não está em execução.

Os lockfiles do npm e Cargo são provenientes dessa execução. O código Rust foi formatado com rustfmt antes dos testes e depois reintegrado ao repositório. Os CI agora usa dependências fixadas pelos lockfiles e verifica a formatação Rust.

<a id="vérifications-locales-complémentaires"></a>

## Verificações locais adicionais

- 2026-11-30, extensões MCP : 27 ferramentas publicadas; 102 testes Rust aprovados no total (101 testes do workspace e um cenário nativo adicional com Xvfb/D-Bus), além de formatação e Clippy com avisos tratados como erros. O cenário nativo exercita as 27 ferramentas pelo socket real, incluindo quatro consultas semânticas usando um servidor de teste LSP . Os testes também cobrem lotes atômicos de planos, transferências após mais de 100 eventos, isolamento de conversas e duas reservas concorrentes com um único proprietário. Os outros três testes ignorados permanecem fora do escopo desta verificação. Os 90 testes Node, 29 testes de componentes e 76 cenários Playwright passaram, assim como TypeScript e Vite. O cenário de compartilhamento verifica a recusa padrão, publicação de um buffer não salvo e revogação. A primeira suíte no navegador com seis workers teve dois tempos limite de carregamento e uma colisão de traces devido a uma inicialização paralela; a execução completa isolada com dois workers passou sem falhas. Esses resultados continuam sendo relatados pelo agente.

- 2026-11-30: formatação, Clippy com avisos tratados como erros e 96 testes Rust do workspace passaram no Docker. O teste nativo adicional `native_mcp_socket_exercises_all_tools_and_access_boundaries` passou com Xvfb e D-Bus isolados: chamadas JSON-RPC pelo socket Unix real, efeitos das 14 ferramentas sobre um projeto Git temporário e um banco de dados SQLite , persistência, conflito de revisão sem adição de evento, permissões do socket e rejeição de operações ou caminhos proibidos. Os outros três testes ignorados (servidores de linguagem reais, recuperação nativa do WebKit e medição de vazão) não fazem parte desta verificação. Os nove testes de links da documentação e do gerador da wiki passaram. Os resultados são relatados pelo agente, não verificados independentemente pelo M8ven.

- Renderização no Firefox headless a 1.500 × 950, inspecionada visualmente.
- O editor simplificado é exibido explicitamente quando Mônaco não está disponível.
- Testes Node e build da interface com ferramentas disponíveis localmente.
- Histórico e árvores Git locais sincronizados com os commits publicados, com verificação dos SHAs.
- 2026-11-24: os 14 testes de instalação Python passaram. O AppImage e o `.deb` reais foram compilados no Docker (Ubuntu 22.04) e verificados por `check-package.mjs`, depois o AppImage foi instalado localmente usando `install.sh`. `smoke-release.sh` passou no Ubuntu 22.04 e 24.04: instalação sem privilégios administrativos, ponte MCP integrada, resolução de bibliotecas e aplicativo mantido aberto por 15 segundos em tela virtual. Os contêineres fornecem bibliotecas gráficas básicas do desktop Linux; GTK, WebKit e FUSE não estão pré-instalados.
- 2026-11-24: biblioteca `galeata-agent-protocol` : 31 testes Rust passaram (reprodução de sessões capturadas de Claude Code 2.1.331 e Codex 0.172.0, transporte de ponta a ponta com um CLI, encerramento de grupo de processos e falha ao iniciar um turno em Codex). Rustfmt, Clippy com avisos tratados como erros e toda a suíte de testes do workspace passaram no Docker. Testes escritos em JavaScript, compilação do frontend e suíte Playwright passaram, incluindo a preservação de rascunhos entre abas e a visualização compartilhada. A retomada do Claude foi testada com um diretório de configuração personalizado.

A rede do shell local não permitia clonar repositórios Git nem acessar o registro npm. Rust, Cargo e as ferramentas de desenvolvimento GTK/WebKitGTK não estavam instalados; as bibliotecas de runtime estavam presentes. O GitHub conector permitiu publicar o código e verificar sua compilação em runners Linux. Portanto, o aplicativo de desktop não foi iniciado interativamente nesta estação de trabalho.

<a id="essais-restant-à-effectuer"></a>

## Testes restantes

- Cenário interativo nativo: abrir uma pasta, editar, usar o terminal, salvar, fechar com buffers modificados e restaurar abas.
- Inicialização e retomada reais do Codex e Claude Code ; atualizar o plano usando sua conexão por meio de MCP, vários agentes e transferências.
- Chaveiro Secret Service e conexões de conta com GitHub/GitLab, incluindo tokens expirados, acesso negado e indisponibilidade da rede.
- Carga em grandes repositórios, uso de memória e limites de inicialização/pesquisa. Os valores planejados continuam sendo metas, não resultados medidos.
- Lançamento interativo no Pop!_OS 22.04 e outras distribuições Linux; suporte a macOS ou Windows não foi anunciado nesta versão.
- Primeira execução remota do fluxo `release.yml` e publicação de uma GitHub Release. As verificações do AppImage foram executadas localmente no Docker.

<a id="reproduire-les-contrôles"></a>

## Reproduzir as verificações

Em 2026-11-25, a seleção do modelo foi verificada sem solicitação de inferência: Claude Code retorna seu catálogo durante a inicialização e confirma `set_model` ; Codex retorna seu catálogo por meio de `model/list`. Testes de protocolo cobrem confirmação ou rejeição do lado Claude, paginação no Codex, e o envio do modelo selecionado a `turn/start`. Os cenários Playwright verificam listas específicas por provedor e a preservação da seleção de cada conversa.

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

Os pré-requisitos para Linux são detalhados no README. O pacote está disponível nos artefatos do fluxo; isso não constitui uma versão estável publicada.


<a id="composants-react"></a>

### Reagir componentes

`npm run test:components` executa Vitest com jsdom e Testing Library. Esta suíte também está incluída em `npm test`.
`ChoicePicker` e `ChoiceGroup` são compartilhados entre modelos, modos e preferências.
Testes isolados cobrem seleção, estado desativado, fechamento, foco e navegação por teclado.
Os testes Playwright mantêm as verificações de conexões entre conversas, persistência e fluxos de trabalho.
Um teste de componente não substitui a validação visual nativa nem cenários funcionais de ponta a ponta.

<a id="parcours-des-missions"></a>

## Fluxo de trabalho da missão

A [guia de missão](missions.md) descreve o fluxo atual, a conclusão explícita pelo piloto, a integração automática, os conflitos e a recuperação limitada. Há um executor sequencial por conversa. Os resultados históricos de testes acima, por si sós, não validam esse fluxo em um aplicativo instalado. As verificações relatadas pelos agentes permanecem `agent_reported`.


<a id="signaux-locaux-bilan-et-mémoire-projet"></a>

## Sinais locais, resumo de verificações e memória do projeto

A conversa exibe um sinal após três falhas explícitas de um comando com o mesmo rótulo entre os últimos 64 itens carregados da solicitação atual, reiniciando após uma alteração observada. Uma execução bem-sucedida zera o contador desse comando. Após essas falhas, seis leituras ou pesquisas com o mesmo rótulo e final de saída idêntico também disparam um sinal indicativo; uma alteração observada em arquivo zera esse contador. Esse sinal não comprova falta de progresso funcional. Não detecta loops semânticos nem comandos renomeados. Dispensá-lo afeta apenas a visualização atual. No máximo uma solicitação de diagnóstico limitada pode ser enviada por essa visualização, mediante ação explícita e quando o agente estiver disponível. Tarefas normais não exigem chamadas adicionais ao modelo.

O resumo opcional mostra apenas comandos de teste, build ou verificação reconhecidos na solicitação atual e com saída disponível. Não inclui a resposta do assistente nem os artefatos gerais do projeto. A saída continua sendo relatada pelo agente, sem verificação independente. Se nenhuma verificação for reconhecida, nenhum resumo é exibido. Nenhum estado de integração é inferido.


A memória do projeto funciona em segundo plano. O botão Memória, à direita da contagem de subagentes, abre uma visualização somente leitura e carrega as notas ao abri-la. O piloto pode registrar uma decisão duradoura durante um turno normal. Galeata seleciona até quatro notas relevantes e limita seu tamanho combinado. As instruções repositório e a solicitação atual têm precedência. Notas antigas permanecem armazenadas com seu estado original.

<a id="diagnostic-de-latence-des-missions"></a>

### Análise de latência das missões

A inspeção do código mostra quatro varreduras durante a preparação (origem inicial, duas cópias e origem final), incluindo hashing do conteúdo. Preservam a consistência apesar de alterações simultâneas. Eventos incrementais de texto são excluídos da persistência de runtime. A visualização da missão agrupa notificações por 150 ms. Fragmentos incrementais de conteúdo isolados não disparam mais notificações de status nem releituras de status associadas; continuam sendo exibidos pelo fluxo da conversa. Inicialização e troca de modelo aguardam confirmações do provedor com tempos limite definidos. O catálogo disponível de um executor reutilizado agora evita outra solicitação e sua espera máxima de dois segundos. Uma varredura e hashing aproximados em Python desta cópia (929 arquivos, 23,2 MB) levaram 767, 292 e 81 ms, afetados pelo cache de disco; não medem a preparação em Rust nem a latência de ponta a ponta. Ainda não foram medidas economias reais de tempo. Preço e capacidade não determinam latência: uma política de custo pode alterar a duração total e deve ser avaliada usando tarefas comparáveis. Piloto/executor transferências e duplicação de contexto continuam sendo possíveis custos, sem medições comparativas aqui. As verificações de integração e permissões são preservadas.

Instalação local a partir de cópia privada sem metadados Git usa ID `snapshot` calculado a partir da impressão digital do `.deb`. Esse identificador descreve o pacote compilado e não afirma identificar seu código-fonte commit .
