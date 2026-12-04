[English](../en/README.md) · [Français](../fr/README.md) · [Español](../es/README.md) · [Português (Brasil)](README.md) · [Deutsch](../de/README.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="galeata"></a>

# Galeata

Um IDE local para desenvolver com seus agentes: arquivos, código, terminal, Git, plano ao vivo e retomar sessões no mesmo espaço.

**Lançar `0.2.0`. Linux x86_Apenas 64.** A compilação, testes e pacote Debian são validados no CI. Testes interativos e conexões de conta ainda são necessários; veja [estado da verificação](validation.md).

A interface começa em inglês. Francês, espanhol, português brasileiro, alemão e exceções de domínio estão disponíveis nas preferências. README e wiki apresentam primeiro documentação em inglês; a versão em francês permanece acessível por links de idioma.

Pacotes e notas de lançamento são publicados no [página de lançamento `0.2.0`](https://github.com/OlivierLB/Galeata/releases/tag/v0.2.0) após o bem sucedido oleoduto de publicação.

A versão `0.2.0` adiciona missões locais em cópia privada com integração explícita pelo piloto, a memória do projeto, a visualização de Markdown e o tópico compartilhado de trocas entre agentes. Missões aceitam grandes arquivos pré-existentes sem reescrevê-los quando eles estão inalterados. O site público apresenta a documentação em todas as cinco línguas.

<a id="documentation"></a>

## Documentação

- [Instalar Galeata](installation.md)
- [Desenvolver e compilar](development.md)
- [Editor](editor.md)
- [Git](git.md)
- [Configuração da Ferramenta AI](tool-configuration.md)
- [Ensaios e verificações](checks.md)
- [Missões locais](missions.md)
- [Contrato MCP](mcp.md)
- [Estado de verificação](validation.md)
- [Mascote](mascot.md)
- [Relés de falhas](crash-relay.md)
- [Tela preta e recuperação do display](webview-recovery.md)
- [Manutenção das dependências](dependabot.md)
- [Contribuir](contributing.md)
- [Segurança](security.md)
- [Política de Privacidade](privacy.md)
- [Tradução da documentação](translation.md)
- [Sítio Web público e publicação automática](publication.md)

<a id="fonctions-de-cette-version"></a>

## Características nesta versão

- Pastas, árvore progressiva, abas, edição de Mônaco e pesquisa paginada ripgrep.
- Páginas dedicadas Arquivos, Pesquisa, Git e Agentes: hospedagem de arquivos, resultados agrupados com visão geral e Git visão geral com comparação.
- Criando arquivos e pastas, renomeando e excluindo arquivos; detecção de alterações externas e recusa de bater silenciosamente.
- Terminal PTY com a shell local; várias abas persistentes enquanto a aplicação permanecer aberta.
- Diff local e indexado, staging, não indexado, commit, branches, worktrees, fetch, pull em fast-forward e push.
- [Gerenciamento Git simplificado](git.md) desde branch inferior esquerdo: branches local/distante, mudança, fusão, resolução/cancelamento da fusão, stash e primeiro push.
- Plano SQLite com histórico transacional, revisão, etapas, bloqueios e propostas de mudança de perímetro.
- Lançamento e retomada de Codex / Claude Code ; descoberta local de suas sessões associadas ao arquivo.
- Escolha do modelo por conversação AI, entre os modelos referidos pelo CLI o fornecedor; a escolha aplica-se à mensagem seguinte, após o final da ronda actual.
- Agentes Compositores: `/` Abra os controles, `@` procurar por um arquivo de projeto e `$` Procurando por uma habilidade instalada. As referências são inseridas no rascunho para releitura antes do envio. A habilidade é chamada por uma instrução explícita com seu caminho `SKILL.md`.
- Modo de Plano para Claude e Codex (modo de colaboração nativo) Codex, aplicado na próxima rodada). `Maj+Tab` Passa por modos; `Ctrl+Alt+P` Plano alternativo e Auto. `/compact` ou indicador « Contexte » usa a compactação nativa da conversa em repouso.
- No compositor: `Ctrl+Alt+F` arquivos, `Ctrl+Alt+S` competências, `Ctrl+Alt+C` compactação e `Ctrl+Alt+/` Ordens. Setas para procurar sugestões, Entre para escolher e Escapar para fechar ; `Maj+Entrée` adicionar uma linha.
- `Tab` colocar o rascunho na linha de conversação, Codex Como Claude. As mensagens começam uma a uma após o final completo da rodada anterior, inclusive em outra aba; se o agente já estiver em repouso, a primeira parte imediatamente. Uma autorização pendente ou pergunta bloqueia o envio. Falha ou interrupção pausa a linha; você pode retirá-la ou remover uma mensagem. `Entrée` Mantenha o carregamento imediato. A linha permanece na memória enquanto a conversa estiver aberta.
- [Mascote de tartaruga](mascot.md) animado no fundo da barra de navegação: reflexão, escrita, ferramentas, espera e celebrações, com pausa e respeito pela redução de animações.
- Botão « Texte uniquement » esconder e re-exibir comandos, ferramentas e raciocínio; a escolha é armazenada e os pedidos de autorização permanecem acessíveis.
- MCP : consulta dos controles e handoffs, contexto de editor compartilhado com permissão, operações planejadas, reservas de arquivos cooperativos e navegação semântica autorizada por projeto. Ver [contrato MCP](mcp.md).
- Atividades e subagents notificada via MCP ; metadados históricos quando disponíveis; handoffs e comunicação de processos reclamados por vários agentes.
- Restaurar arquivos abertos, paleta `Ctrl P`, backup `Ctrl S`, painel terminal com Ctrl e tecla de acento grave.

Uma conclusão anunciada não significa que seus testes tenham passado. Controles comunicados por um agente conservam a proveniência `agent_reported`. Um status de agente é uma declaração datada, não uma dedução do texto do terminal.

<a id="architecture"></a>

## Arquitetura

```text
React / TypeScript ── commandes Tauri ──┐
                                      ├── services Rust ── fichiers / Git / SQLite / PTY
Codex / Claude ── MCP stdio ── socket ──┘
```

O processo do escritório é a fonte da verdade. `galeata-mcp` é uma ponte de transporte para este processo; não cria uma segunda base de dados e não gerencia outro índice de arquivos. Ver [o contrato MCP](mcp.md).

Os comandos do sistema recebem argumentos estruturados, sem concatenação em uma shell. Pesquisas e comandos têm uma duração e tamanho de saída limitados. Operações Git remotas usam seus mecanismos de autenticação Git existentes. Conexões para API utilizar uma token separado, armazenado na system keyring.

Os dados do IDE residem no diretório de aplicativos Linux do Tauri, normalmente `$XDG_DATA_HOME/dev.olivierlb.galeata` ou `~/.local/share/dev.olivierlb.galeata`. Nenhum conteúdo de sessão é enviado para um serviço Galeata. Lançar um Fornecedor AI Manter as regras de rede e confidencialidade deste prestador.

<a id="limites-actuelles"></a>

## Limites actuais

- Integração inicial com CLI Codex e Claude Code ; formatos de sessão locais podem evoluir. As versões exatas de compatibilidade ainda precisam ser validadas como nativas.
- Descoberta limitada: 5.000 arquivos de sessão coletados, 3.000 analisados e 100 sessões devolvidas. A primeira e última janela de 64 Kio são examinadas; Alguns resumos podem não estar disponíveis.
- Arquivos UTF-8 até 2 Mio. Diferentes arquivos binários e codificações são reportados.
- Não LSP completa, depurador, extensões de código VS, hospedagem de agentes ou sincronização em nuvem nesta versão.
- Os agentes podem não comunicar a sua atividade. A MCP não garante uma observação exaustiva; as saídas terminais permanecem acessíveis.
- Sem restauração de processo após o desligamento da aplicação. As sessões podem ser replicadas através das ferramentas que as suportam.
- As listas remotas são limitadas a 50 PR/MR, 100 arquivos e 100 resultados CI ; os periódicos de paginação e escrita remotos continuam a ser adicionados.
- Os conflitos do Git são tratados no editor ou terminal; nenhuma mescla automática é ativada.
- Um cofre do Serviço Secreto é necessário para tokens DAPI. Não há sinal de emergência.

Os orçamentos de desempenho do plano são objetivos, não resultados medidos. Medidas relativas repository 50.000 arquivos e testes interativos de integração ainda estão para ser realizados.

<a id="identité"></a>

## Identidade

Logotipo original fornecido pelo OlivierLB, preservado em `public/galeata-logo.svg`Os ícones do Linux derivam do seu símbolo. Paleta : azul noturno `#19254B` e lavanda `#BFA9F6`.

<a id="licence-et-contributions"></a>

## Licença e contribuições

Galeata é distribuído sob [PolyForm Shield 1.0.0](../../LICENSE). Seu código fonte está disponível; esta licença não é uma licença de código aberto na acepção da OSI.

Você pode usar Galeata, especialmente em sua atividade profissional, modificá-lo e contribuir para o projeto. A licença proíbe o fornecimento de um produto concorrente nas condições e com excepção do seu texto oficial, incluindo um produto concorrente gratuito. Não proíbe todos os garfos e não exige que as alterações sejam devolvidas.

Garfos para contribuições são bem-vindos: ver [CONTRIBUIÇÃO. md](contributing.md). A licença deve ser autêntica; este resumo não a altera. Dependências e recursos de terceiros mantêm as respectivas licenças.
