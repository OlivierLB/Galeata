[English](../en/security.md) · [Français](../fr/security.md) · [Español](../es/security.md) · [Português (Brasil)](security.md) · [Deutsch](../de/security.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="sécurité"></a>

# Segurança

<a id="versions-prises-en-charge"></a>

## Versões suportadas

Galeata está em desenvolvimento ativo. As correções de segurança são aplicadas
à branch `main` e à versão publicada mais recente. Versões anteriores
não recebem correções separadas.

<a id="signaler-une-vulnérabilité"></a>

## Relatar uma vulnerabilidade

Use o [comunicação privada de vulnerabilidades GitHub](https://github.com/OlivierLB/Galeata/security/advisories/new).
Não divulgue vulnerabilidades ou segredos em uma issue ou pull request pública.

Informe a versão ou commit, os passos para reproduzir, o possível impacto
e, se necessário, um exemplo mínimo sem credenciais ou dados pessoais.
O mantenedor pode discutir a issue com você em particular por meio do relatório e coordenar
o lançamento da correção. Não há garantia de prazo de resposta.

Se uma credencial tiver sido exposta, revogue-a imediatamente junto ao provedor:
Excluir o arquivo ou commit não é suficiente para invalidar um segredo.

<a id="limites-du-mcp-interne"></a>

## Limites de MCP Interno

A MCP é um serviço local que usa stdio e um socket Unix, vinculado a um projeto aberto. Não expõe HTTP público API nem conexão OAuth. O acesso depende das permissões do Linux: diretório de dados do aplicativo `0700`, socket `0600`. Um processo executado na mesma conta está dentro desse limite de confiança; outro usuário com privilégios administrativos também pode contornar essas permissões.

As ferramentas publicadas e seus efeitos são descritos no [contrato MCP](mcp.md). Arquivos e diffs são restritos ao projeto, rejeitando caminhos ascendentes e absolutos, `.git` metadados e links simbólicos que apontem para fora do projeto. Ferramentas de pesquisa e Git podem executar `rg` e `git` com argumentos estruturados, limites de tempo e de saída. Ferramentas somente leitura não permitem que os chamadores forneçam comandos arbitrários. As ferramentas de missão iniciam um executor em uma cópia privada e permitem que o piloto dispare a integração automática no original, com proteção dos buffers e verificações de versão. Essa cópia não é um sandbox do sistema operacional para comandos ou acesso à rede. Consulte o [guia de missão](missions.md) para limitações e recuperação. As ferramentas `code.*` também podem iniciar servidores de linguagem configurados pelo usuário quando ele autorizou isso para o projeto. Esses processos não são confinados pelo MCP e mantêm seus próprios acessos. O servidor MCP não fornece acesso ao chaveiro que contém tokens.

Ferramentas de plano podem substituir o objetivo, as etapas ou seus estados; revisões evitam sobrescritas silenciosas de alterações simultâneas. Outras operações de salvamento adicionam declarações ou exibem um arquivo na interface. Esses recursos não comprovam que as afirmações de um agente sejam verdadeiras: uma verificação relatada permanece `agent_reported`.

Esta restrição aplica- se ao servidor MCP ligado Galeata. Os CLI Codex e Claude Code, terminais, verificações e servidores de linguagem iniciados pelo usuário são processos separados, sujeitos a suas próprias permissões e configurações. Conteúdo de arquivos, instruções do projeto e resultados de ferramentas continuam sendo entradas potencialmente não confiáveis para um agente.

A [relé de falhas](crash-relay.md) é um serviço separado, sob `services/crash-relay/`. Suas variáveis de implantação (`GITHUB_TOKEN`, `GITHUB_TOKEN_FILE`, `GITHUB_REPOSITORY`, `LISTEN_HOST`, `PORT`) não são configurações a fornecer ao MCP cliente. Seu token é usado para contatar GitHub para relatórios; não é distribuído com o aplicativo nem lido pelo MCP. Uma análise do conjunto repositório podem listar ambos os componentes em um inventário; seus acessos devem ser avaliados separadamente.

Para encontrar os manipuladores: [`mcp.rs`](../../src-tauri/src/mcp.rs) publica esquemas, valida chamadas e atende o socket; [`State::dispatch` em `lib.rs`](../../src-tauri/src/lib.rs) recebe chamadas com `agent=true`, aplica verificações de autorização e chama [`store.rs`](../../src-tauri/src/store.rs), [`workspace.rs`](../../src-tauri/src/workspace.rs) ou [`git.rs`](../../src-tauri/src/git.rs). Novas visualizações, reservas e operações específicas estão em [`agent_tools.rs`](../../src-tauri/src/agent_tools.rs). [`galeata-mcp.rs`](../../src-tauri/src/bin/galeata-mcp.rs) trata apenas o transporte stdio para esse socket. O [teste nativo](../../src-tauri/src/mcp_native_tests.rs) usa esse fluxo de produção sem substituir os manipuladores.

<a id="reproduire-les-vérifications-mcp"></a>

## Reproduza as verificações MCP

Testes unitários verificam as quatro anotações, os argumentos exigidos e o roteamento dos 27 nomes publicados. O teste nativo `native_mcp_socket_exercises_all_tools_and_access_boundaries` passa pelo socket Unix real, pelo protocolo JSON-RPC e pelo `State::dispatch` com um projeto Git e uma base SQLite banco de dados, ambos temporários. Verifica os efeitos das 27 ferramentas, a persistência de planos e eventos, conflitos de revisão, permissões do socket, caminhos proibidos e operações exclusivas da interface. Não inicia um provedor AI nem usa uma conta remota. Um servidor de teste LSP verifica o transporte real das quatro solicitações semânticas sem instalar um servidor de terceiros.

```sh
sh scripts/build-linux-docker.sh check
```

Esse script também executa o teste nativo em uma tela virtual e em uma sessão D-Bus isolada. A [CI](../../.github/workflows/ci.yml) faz o mesmo. Passar nesses testes não equivale a uma auditoria externa ou observação independente do M8ven. A política de privacidade descreve o [dados e destinatários](privacy.md), incluindo relatórios automáticos de falhas.

<a id="contexte-éditeur-et-réservations"></a>

## Contexto do editor e reservas

Compartilhamento de buffers e acesso semântico são duas permissões locais separadas, desativadas por padrão e ativadas apenas pela interface no projeto atual. Seleção e alterações não salvas são acessíveis apenas quando o compartilhamento do editor está ativado; snapshots expiram após 30 segundos. Reservas de arquivos são cooperativas, temporárias e restritas ao projeto; não são bloqueios do sistema de arquivos. A liberação e a renovação exigem o token da reserva, a sessão proprietária e a conversa original. Leituras de atividade e transferência filtram por conversa antes de limitar os resultados.
