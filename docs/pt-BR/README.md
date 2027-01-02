[English](../en/README.md) · [Français](../fr/README.md) · [Español](../es/README.md) · [Português (Brasil)](README.md) · [Deutsch](../de/README.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="galeata"></a>

# Galeata

Um IDE local para Claude Code e Codex. Delegue tarefas em cópias privadas do projeto e integre as alterações sem sobrescrever edições não salvas nem alterações em conflito.

**Lançar `0.2.0`. Linux x86_Apenas 64.** A compilação, os testes e o pacote Debian são validados na CI. Testes interativos e conexões a contas ainda precisam ser verificados; consulte [estado da verificação](validation.md).

A interface usa inglês por padrão. Francês, espanhol, português brasileiro, alemão e exceções por domínio estão disponíveis nas Preferências. O README e o wiki exibem primeiro a documentação em inglês, com links para o francês.

Pacotes e notas de lançamento são publicados no [página de lançamento `0.2.0`](https://github.com/OlivierLB/Galeata/releases/tag/v0.2.0) após a conclusão bem-sucedida do pipeline de publicação.

A versão `0.2.0` adiciona missões locais em cópias privadas, integração explícita pelo piloto, memória do projeto, prévia Markdown e uma conversa compartilhada entre agentes. As missões preservam arquivos grandes preexistentes que não foram modificados. O site público oferece documentação em cinco idiomas.

<a id="documentation"></a>

## Documentação

- [Instalar Galeata](installation.md)
- [Desenvolvimento e compilação](development.md)
- [Editor](editor.md)
- [Git](git.md)
- [Configuração das ferramentas de AI](tool-configuration.md)
- [Ensaios e verificações](checks.md)
- [Missões locais](missions.md)
- [Contrato MCP](mcp.md)
- [Estado de verificação](validation.md)
- [Mascote](mascot.md)
- [Serviço de relatórios de falhas](crash-relay.md)
- [Tela preta e recuperação do display](webview-recovery.md)
- [Manutenção de dependências](dependabot.md)
- [Contribuir](contributing.md)
- [Segurança](security.md)
- [Política de Privacidade](privacy.md)
- [Tradução da documentação](translation.md)
- [Sítio Web público e publicação automática](publication.md)

<a id="fonctions-de-cette-version"></a>

## Características nesta versão

- Pastas, árvore de arquivos progressiva, abas, editor Monaco e busca ripgrep paginada.
- Páginas dedicadas a Arquivos, Busca, Git e Agentes: tela inicial de arquivos, resultados agrupados com prévia e visão geral do Git com visualizador de diff.
- Criar arquivos e pastas, renomear e excluir arquivos, detectar alterações externas e impedir sobrescritas silenciosas.
- Terminal PTY com o shell local, com várias abas mantidas enquanto o aplicativo estiver aberto.
- Diffs da árvore de trabalho e da área de staging, staging, retirada da área de staging, commit, branches, worktrees, fetch, pull com fast-forward e push.
- [Gerenciamento Git simplificado](git.md) a partir da branch no canto inferior esquerdo: branches locais e remotos: troca de branch, mesclagem, resolução e cancelamento de conflitos de mesclagem, stash e primeiro push.
- Plano SQLite com histórico transacional, revisões, etapas, bloqueios e propostas de alteração de escopo.
- Iniciar e retomar Codex / Claude Code ; descobrir sessões locais vinculadas à pasta.
- Seleção de modelo por conversa de AI, entre os modelos retornados pela CLI do provedor. A escolha se aplica à próxima mensagem, após o término do turno atual.
- Campo de mensagem de Agentes: `/` abre os comandos, `@` busca arquivos do projeto e `$` busca skills instaladas. As referências são inseridas no rascunho para revisão antes do envio. Uma skill é invocada por uma instrução explícita com seu caminho `SKILL.md`.
- Modo de Plano para Claude e Codex (modo de colaboração nativo do Codex, aplicado no próximo turno). `Maj+Tab` alterna entre os modos; `Ctrl+Alt+P` alterna entre Plano e Auto. `/compact` ou o « Contexte » usa a compactação nativa quando a conversa está ociosa.
- No compositor: `Ctrl+Alt+F` arquivos, `Ctrl+Alt+S` competências, `Ctrl+Alt+C` compactação e `Ctrl+Alt+/` comandos. Use as setas para navegar pelas sugestões, Enter para selecionar e Esc para fechar; `Maj+Entrée` insere uma nova linha.
- `Tab` coloca o rascunho na fila da conversa, tanto para Codex quanto para Claude. As mensagens são enviadas uma a uma, após o fim do turno anterior, mesmo em outra aba. Se o agente estiver ocioso, a primeira mensagem é enviada imediatamente. Solicitações de permissão ou perguntas pendentes bloqueiam o envio. Uma falha ou interrupção pausa a fila. Você pode retomá-la ou remover uma mensagem. `Entrée` continua enviando imediatamente. A fila permanece na memória enquanto a conversa estiver aberta.
- [Mascote de tartaruga](mascot.md) animada na parte inferior da barra de navegação: reflexão, escrita, ferramentas, espera e comemorações, com pausa e suporte à redução de animações.
- Botão « Texte uniquement » para ocultar ou mostrar comandos, ferramentas e raciocínios. A escolha é salva; as solicitações de permissão continuam acessíveis.
- MCP : consultar verificações e transferências, compartilhar contexto do editor com permissão, executar operações específicas sobre o plano, reservar arquivos cooperativamente e usar navegação semântica autorizada pelo projeto. Consulte o [contrato MCP](mcp.md).
- Atividades e subagentes declarados por meio de MCP ; metadados históricos quando disponíveis; transferências e sinalização de arquivos reivindicados por vários agentes.
- Restaurar arquivos abertos, abrir a paleta `Ctrl P`, salvar `Ctrl S`e alternar o painel do terminal com Ctrl e acento grave.

Uma etapa declarada concluída não significa que seus testes passaram. Verificações relatadas por agentes mantêm a proveniência `agent_reported`. O estado de um agente é uma declaração com data e hora, não uma inferência extraída das saídas do terminal.

<a id="architecture"></a>

## Arquitetura

```text
React / TypeScript ── commandes Tauri ──┐
                                      ├── services Rust ── fichiers / Git / SQLite / PTY
Codex / Claude ── MCP stdio ── socket ──┘
```

O processo de desktop é a fonte de verdade. `galeata-mcp` é uma ponte de transporte para esse processo. Não cria um segundo banco de dados nem mantém outro índice de arquivos. Consulte [o contrato MCP](mcp.md).

Comandos do sistema recebem argumentos estruturados, sem concatenação no shell. Buscas e comandos têm duração e volume de saída limitados. Operações Git remotas usam a autenticação Git existente. Conexões às API utilizar uma token reservado para esse fim, armazenado no chaveiro do sistema.

Os dados do IDE ficam no diretório de dados de aplicativos Tauri no Linux, normalmente `$XDG_DATA_HOME/dev.olivierlb.galeata` ou `~/.local/share/dev.olivierlb.galeata`. Nenhum conteúdo de sessão é enviado para um serviço Galeata. O uso de um provedor de AI mantém as políticas de rede e de privacidade desse provedor.

<a id="limites-actuelles"></a>

## Limitações atuais

- Integração inicial com a CLI Codex e Claude Code ; formatos de sessões locais podem mudar. A compatibilidade exata das versões ainda precisa de validação nativa.
- Descoberta limitada: até 5.000 arquivos de sessão coletados, 3.000 analisados e 100 sessões retornadas. São examinadas as primeiras e últimas janelas de 64 KiB. Alguns resumos podem estar indisponíveis.
- Arquivos UTF-8 de até 2 MiB. Arquivos binários e outros formatos de codificação são sinalizados.
- Não LSP com suporte completo, depurador, extensões VS Code, hospedagem de agentes ou sincronização em nuvem nesta versão.
- Os agentes podem não comunicar a sua atividade. A MCP não garante observação completa. As saídas do terminal permanecem acessíveis.
- Os processos não são restaurados após o fechamento do aplicativo. As sessões ainda podem ser retomadas com ferramentas que oferecem esse recurso.
- Listas remotas limitadas a 50 PRs/MRs, 100 arquivos e 100 resultados de CI ; a paginação remota e as revisões com salvamento ainda não foram implementadas.
- Conflitos Git são tratados no editor ou no terminal. Nenhuma mesclagem Git automática é iniciada.
- Um cofre Secret Service operacional é necessário para tokens of API. Não há armazenamento alternativo em texto simples.

Os limites de desempenho do plano são metas, não resultados medidos. Benchmarks em um repositório com 50.000 arquivos e testes interativos de integração ainda precisam ser realizados.

<a id="identité"></a>

## Identidade

Logotipo original fornecido pelo OlivierLB, preservado em `public/galeata-logo.svg`. Os ícones Linux derivam de seu símbolo. Paleta: azul-meia-noite `#19254B` e lavanda `#BFA9F6`.

<a id="licence-et-contributions"></a>

## Licença e contribuições

Galeata é distribuído sob [PolyForm Shield 1.0.0](../../LICENSE). O código-fonte está disponível. A licença não é uma licença de código aberto aprovada pela OSI.

Você pode usar Galeata, inclusive profissionalmente, modificá-lo e contribuir com o projeto. A licença proíbe oferecer um produto concorrente, inclusive gratuito, nos termos e exceções de seu texto oficial. Não proíbe todos os forks nem exige que as alterações sejam devolvidas ao projeto.

Garfos para contribuições são bem-vindos: ver [CONTRIBUIÇÃO. md](contributing.md). O texto oficial da licença prevalece; este resumo não o modifica. Dependências e recursos de terceiros mantêm suas respectivas licenças.
