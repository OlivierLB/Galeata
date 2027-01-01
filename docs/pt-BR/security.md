[English](../en/security.md) · [Français](../fr/security.md) · [Español](../es/security.md) · [Português (Brasil)](security.md) · [Deutsch](../de/security.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="sécurité"></a>

# Segurança

<a id="versions-prises-en-charge"></a>

## Versões suportadas

Galeata está em desenvolvimento ativo. São aplicadas correcções de segurança
à branch `main` e a última versão publicada. As versões antigas
não receber sistemas separados.

<a id="signaler-une-vulnérabilité"></a>

## Relatar uma vulnerabilidade

Usa-o. [comunicação de vulnerabilidade privada GitHub](https://github.com/OlivierLB/Galeata/security/advisories/new).
Não publicar quaisquer falhas ou segredos em uma issue ou pull request Público.

Indicar a versão ou commit, fases reprodutivas, possível impacto
e, se necessário, um exemplo mínimo sem identificadores ou dados pessoais.
O mantenedor poderá trocar com você neste alerta privado e coordenar
publicação da correcção. Nenhum período de resposta é garantido.

Se tiver sido exposto um identificador, revogá-lo imediatamente do fornecedor:
apagar arquivo ou arquivo commit Não o suficiente para invalidar um segredo.

<a id="limites-du-mcp-interne"></a>

## Limites de MCP Interno

A MCP interna é um serviço local stdio e soquete Unix, ligado a um projeto aberto. Ele não expõe qualquer conexão HTTP público API ou OAuth. O acesso é baseado em permissões Linux: Diretório de aplicativos `0700`, soquete `0600`Um processo realizado sob a mesma conta permanece dentro desta área de confiança; outro usuário com privilégios administrativos também pode contornar essas permissões.

As ferramentas publicadas e os seus efeitos são descritos no [contrato MCP](mcp.md). Os arquivos e diferenças permanecem confinados ao projeto, com recusa de caminhos pai, caminhos absolutos, metadados `.git` e ligações simbólicas emergentes do projeto. As ferramentas de pesquisa e o Git podem ser lançados `rg` e `git` com argumentos estruturados, duração limitada e saída. As ferramentas de leitura não fornecem controle arbitrário. Ferramentas de missão, no entanto, lançar um performer em uma cópia privada e permitir que o driver para desencadear integração automática no original, com proteção de buffer e controle de versão. Esta cópia não constitui um sistema de contenção de comandos ou rede. Ver [guia de missão](missions.md) Para limites e recuperação. Ferramentas `code.*` também pode executar servidores de linguagem configurados pelo usuário quando o usuário tiver autorizado para este projeto; Estes processos não são limitados pelo MCP e manter o seu próprio acesso. A MCP não dá acesso ao cofre tokens.

As ferramentas de planejamento podem substituir o objetivo, etapas ou condição; revisões impedem o colapso silencioso de uma modificação concorrente. Outros itens adicionam instruções ou apresentam um arquivo na interface. Estas funções não provam a veracidade das declarações de um agente: uma auditoria reportada permanece `agent_reported`.

Esta restrição aplica- se ao servidor MCP da Galeata. CLI Codex e Claude Code, o terminal, controles e servidores de linguagem lançados pelo usuário são processos separados, sujeitos às suas próprias permissões e configurações. O conteúdo de arquivos, instruções de projeto e resultados de ferramentas continua sendo uma entrada potencialmente não confiável para um agente.

A [relés de colisão](crash-relay.md) é um serviço separado, sob `services/crash-relay/`As suas variáveis de implantação (`GITHUB_TOKEN`, `GITHUB_TOKEN_FILE`, `GITHUB_REPOSITORY`, `LISTEN_HOST`, `PORT`) não são parâmetros a fornecer ao cliente MCP. Som token ao contacto GitHub para relatórios; não é distribuído com a aplicação ou lido pelas ferramentas MCP. Uma análise do conjunto repository podem combinar esses dois componentes no mesmo inventário: seu acesso deve ser avaliado separadamente.

Para encontrar os manipuladores: [`mcp.rs`](../../src-tauri/src/mcp.rs) publica esquemas, valida chamadas e serve soquete; [`State::dispatch` em `lib.rs`](../../src-tauri/src/lib.rs) recebe chamadas com `agent=true`, aplica os guardas de liberação e chamadas [`store.rs`](../../src-tauri/src/store.rs), [`workspace.rs`](../../src-tauri/src/workspace.rs) ou [`git.rs`](../../src-tauri/src/git.rs)Novas visões, reservas e operações direcionadas estão em [`agent_tools.rs`](../../src-tauri/src/agent_tools.rs). [`galeata-mcp.rs`](../../src-tauri/src/bin/galeata-mcp.rs) Só transportem o Stdio para esta tomada. A [teste nativo](../../src-tauri/src/mcp_native_tests.rs) utiliza este caminho de produção sem substituir os manipuladores.

<a id="reproduire-les-vérifications-mcp"></a>

## Reproduzir auditorias MCP

Os testes unitários verificam as quatro anotações, os argumentos necessários e o encaminhamento dos 27 nomes publicados. O teste nativo `native_mcp_socket_exercises_all_tools_and_access_boundaries` através do soquete Unix real, o protocolo JSON-RPC e `State::dispatch` com um projeto Git e uma base SQLite temporário. Ele monitora os efeitos das 27 ferramentas, a persistência de planos e eventos, conflitos de revisão, permissões de soquete, caminhos proibidos e operações de interface. Não lança um fornecedor AI e não usa uma conta remota. Um servidor LSP fixture verifica o transporte real das quatro consultas semânticas sem instalação de servidor de terceiros.

```sh
sh scripts/build-linux-docker.sh check
```

Este script também executa o teste nativo sob uma tela virtual e uma sessão D-Bus isolada. A [CI](../../.github/workflows/ci.yml) Eu também. O êxito destes testes não corresponde a uma auditoria externa ou a uma observação independente do M8ven. A Política de Privacidade descreve [dados e destinatários](privacy.md), incluindo relatórios automáticos de colisão.

<a id="contexte-éditeur-et-réservations"></a>

## Editor de contexto e reservas

Compartilhamento de buffer e acesso semântico são duas permissões locais separadas, desativadas por padrão e ativadas apenas pela interface para o projeto atual. A seleção e as alterações não gravadas só estão disponíveis se o compartilhamento do editor estiver ativo; os instantâneos expiram após 30 segundos. As reservas de arquivos são cooperativas, temporárias e limitadas ao projeto: não são um bloqueio no sistema de arquivos. Liberação e renovação token reserva, proprietário da sessão e conversação original. As leituras da atividade e handoff filtrar a conversa antes de limitar os resultados.
