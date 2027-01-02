[English](../en/mcp.md) · [Français](../fr/mcp.md) · [Español](../es/mcp.md) · [Português (Brasil)](mcp.md) · [Deutsch](../de/mcp.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="mcp-interne"></a>

# MCP Interno

<a id="connexion"></a>

## Conexão

O binário `galeata-mcp` usa JSON-RPC MCP por stdin/stdout, com uma mensagem JSON por linha. Encaminha chamadas para o socket Unix usado pelo Galeata. Os diagnósticos são enviados ao stderr.

```json
{
  "mcpServers": {
    "galeata": {
      "command": "/chemin/vers/galeata-mcp",
      "args": ["--socket", "/chemin/vers/mcp-PID.sock", "--workspace", "IDENTIFIANT_DU_PROJET"]
    }
  }
}
```

A configuração real está disponível em Preferências. Agentes iniciados pelo Galeata recebem sua configuração por argumentos de linha de comando: `-c mcp_servers.galeata…` em vez de Codex, `--mcp-config` em vez de Claude Code. As configurações globais do usuário não são reescritas. Uma sessão lançada antes de uma reinicialização deve ser reiniciada do IDE para receber o novo socket.

O socket fica em um diretório com modo `0700` e tem modo `0600`. Cada ponte é vinculada ao identificador do projeto. Rejeita chamadas se o diretório ativo mudou. O IDE impede trocar de projeto enquanto terminais estão em execução.

<a id="contrat-initial"></a>

## Contrato inicial

| Ferramenta                    | Argumentos essenciais                                               | Resultado                                             |
| ------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------- |
| `mission.ensure` | `objective`, `criteria?` | Cria ou recupera a missão da conversa |
| `mission.send` | `requestId`, `text` | Envia uma instrução ou correção ao mesmo executor isolado |
| `mission.interrupt` | Nenhum | Interrompe a vez do trabalhador sem excluir seus arquivos |
| `mission.status` | Nenhum | Missão, estado e resumo limitado; `null` se ausente |
| `mission.results` | Nenhum | Arquivos modificados e impressão digital para revisão, sem aplicar alterações |
| `mission.propose_integration` | `resolutionId?`, `fingerprint?` | Declara o trabalho pronto, integra todas as alterações seguras e limpa a cópia |
| `checks.status` | Nenhum | As verificações e os estados existentes e o indicador `stale` |
| `checks.output` | `id`, `checkId` | Saída limitada de uma verificação existente |
| `activity.list` | `limit?`, `offset?`, `kind?`, `sessionId?` | `items`, `nextOffset`, limitado à conversa |
| `session.get_handoff` | `sessionId?` | Último transferência da conversa ou `null` |
| `editor.get_context` | `includeContent?` | Contexto partilhado ou `shared: false` |
| `plan.patch` | `revision`, `operations`, `objective?`, `document?` | Plano atómico modificado |
| `activity.claim_files` | `sessionId`, `paths`, `ttlSeconds?`, `claimId?` | ID de reserva temporária e renovação |
| `activity.release_files` | `sessionId`, `paths`, `claimId` | Lançamento de arquivos desta reserva |
| `activity.list_claims` | Nenhum | Reservas ativas do projeto, sem identificadores de liberação |
| `code.symbols` | `path`, `query?` | Símbolos de arquivo, ou pesquisar no projeto com `query` |
| `code.definition` | `path`, `line`, `column` | Configurações do projeto |
| `code.references` | `path`, `line`, `column`, `includeDeclaration?` | Referências no projeto |
| `code.diagnostics` | `path` | Snapshot dos diagnósticos disponíveis |
| `workspace.search_files` | `query`, `offset?`                                                 | `items`, `nextOffset`                                |
| `workspace.search_text`  | `query`, `offset?`                                                 | Arquivo, linha, texto e página seguinte              |
| `workspace.get_context`  | Nenhum                                                              | Projeto, Git, plano, AGENTS.md / CLAUDE.md na raiz |
| `git.get_status`         | Nenhum                                                              | Alterações de ramo e locais                        |
| `git.get_diff`           | `path`, `staged?`                                                  | Versão original/modificada e patch                 |
| `plan.get`               | Nenhum                                                              | Objectivo, etapas e revisão                         |
| `plan.update_step`       | `revision`, `id`, `status`, `note?`                                | Novo plano                                         |
| `plan.set`               | `revision`, `objective`, `steps`, `document?`                      | Novo plano (passos inalterados mantêm o seu estado)   |
| `plan.propose_change`    | `revision`, `reason`, `objective`, `steps`                         | Proposta para revisão em Atividade               |
| `activity.report`        | `message`, `sessionId`, `status`, `parentId?`, `files?`, `stepId?` | Evento com data e hora                                       |
| `verification.record`    | `message`, `command`, `exitCode`, `stepId?`, `sessionId?`          | Resultado de verificação relatado                                      |
| `session.save_handoff`   | `message`, `sessionId`, `nextAction`, `stepId?`                    | Persistido transferência                                  |
| `ui.open_file`           | `path`, `line?`                                                    | Exibe o pedido                                  |
| `ui.show_diff`           | `path`, `staged?`                                                  | Exibe o pedido                                  |

Os estados de etapa são `pending`, `in_progress`, `blocked`, `done`. Os estados de atividade são `running`, `blocked`, `done`. As buscas usam `rg` e as leituras Git usam `git`, com argumentos estruturados e execução limitada. As ferramentas de `code.*` podem iniciar servidores de linguagem autorizados nas Preferências do projeto. Nenhuma ferramenta permite um push para o Git, gravações arbitrárias no projeto original, iniciar um terminal ou acessar o cofre que contém tokens. As ferramentas de missão permitem uma cópia privada e execução de agentes dentro dessa cópia, sujeitas às permissões do provedor. Os limites são descritos no [guia de segurança](security.md) e fluxos de dados na [política de privacidade](privacy.md).

<a id="annotations-des-outils"></a>

### Anotações das ferramentas

Cada ferramenta declara explicitamente os quatro booleanos no [especificação para MCP](https://modelcontextprotocol.io/specification/2025-06-18/schema#toolannotations) :

| Ferramentas | `readOnlyHint` | `destructiveHint` | `idempotentHint` | `openWorldHint` |
| --- | --- | --- | --- | --- |
| `mission.status`, `mission.results`, `workspace.search_files`, `workspace.search_text`, `workspace.get_context`, `git.get_status`, `git.get_diff`, `plan.get`, `checks.status`, `checks.output`, `activity.list`, `session.get_handoff`, `editor.get_context`, `activity.list_claims` | `true` | `false` | `true` | `false` |
| `plan.set`, `plan.update_step`, `plan.patch`, `activity.claim_files`, `activity.release_files` | `false` | `true` | `false` | `false` |
| `mission.ensure`, `mission.interrupt`, `plan.propose_change`, `activity.report`, `verification.record`, `session.save_handoff`, `ui.open_file`, `ui.show_diff` | `false` | `false` | `false` | `false` |
| `mission.send` | `false` | `false` | `false` | `true` |
| `code.symbols`, `code.definition`, `code.references`, `code.diagnostics` | `false` | `false` | `false` | `true` |

`mission.propose_integration` é uma salvamento destrutiva (`readOnlyHint: false`, `destructiveHint: true`, `idempotentHint: false`). Alterações de planos e reservas podem substituir dados existentes. Outras gravações adicionam um evento ou solicitam que algo seja exibido. Ferramentas semânticas podem iniciar um processo configurado e enviar um documento a ele. Portanto, não são anunciadas como operações somente leitura sem efeitos colaterais nem como ambiente fechado. Essas anotações descrevem seus efeitos; o servidor continua impondo controles de acesso.

<a id="contrôles-activités-et-reprise"></a>

## Verificações, atividade e recuperação

`checks.status` e `checks.output` apenas leem verificações já iniciadas pelo IDE. As oito últimas execuções estão disponíveis; a saída mantida é limitada a 16 KiB por verificação. `stale` indica que uma mudança de projeto ou reinicialização tornou o resultado desatualizado em relação ao contexto atual. Essas ferramentas não geram evidência `galeata_observed` nem executam comandos. A saída pode conter texto produzido pelo seu programa: o cliente MCP e seu provedor podem acessá-la.

`activity.list` filtra por conversa antes da paginação: 20 eventos por padrão, no máximo 50, com respostas limitadas a 256 KiB. `nextOffset` permite ler a próxima página. Para eventos de plano muito grandes, `data.truncated: true` substitui os detalhes; consulte `plan.get` para o plano atual. `session.get_handoff` recupera diretamente o último transferência, mesmo que mais de 100 eventos tenham sido registrados desde então. Não lê outras conversas. Pontes antigas sem conversa acessam apenas o contexto histórico do projeto.

<a id="partager-le-contexte-éditeur"></a>

## Compartilhar contexto do editor

In **Preferências → Geral → Contexto do agente**, ativar « Partager le contexte éditeur avec les agents » para o projeto atual. Essa configuração é desativada por padrão, armazenada localmente e disponível apenas na interface. O MCP não pode ativá-la.

`editor.get_context` retorna o arquivo ativo, os metadados dos buffers e o intervalo selecionado. Com `includeContent: true`, inclui também o conteúdo dos buffers e da seleção, incluindo alterações não salvas. São publicados no máximo 20 buffers, priorizando o arquivo ativo e depois os modificados: 16.000 unidades UTF-16 por buffer, 32.000 no total e 4.000 para a seleção. `truncated` indica quando os limites são atingidos. O backend rejeita publicações acima de 256 KiB ou caminhos fora do projeto. Se nada for publicado por 30 segundos, a resposta indica `available: false` ; a atualização ocorre a cada 10 segundos e após alterações no editor. O conteúdo não é armazenado em SQLite. Desativar o compartilhamento limpa o snapshot do backend.

<a id="modifier-le-plan-sans-le-renvoyer-entièrement"></a>

## Modificar o plano sem reenviá-lo por inteiro

`plan.patch` aceita de 1 a 100 operações, aplicadas em ordem:

- `add` : `id`, `title`, possivelmente `status`, `note`, `beforeId`.
- `update` : `id`, então campos `title`, `status` ou `note` a alterar.
- `move` : `id`, com `beforeId` para inserir antes de outra etapa; se nenhum destino for informado, move para o fim.
- `remove` : `id` para remover explicitamente, inclusive uma etapa concluída, se desejado.

```json
{"revision":5,"operations":[{"op":"add","id":"tests","title":"Vérifier le correctif"},{"op":"update","id":"lecture","status":"done"},{"op":"move","id":"tests","beforeId":"livraison"}]}
```

Campos não afetados e o histórico das outras etapas são preservados. Uma operação inválida cancela o lote inteiro, sem adicionar evento nem consumir revisão. Uma revisão desatualizada gera `REVISION_CONFLICT` ; releia antes de tentar novamente.

<a id="réserver-des-fichiers-entre-agents"></a>

## Reservar arquivos entre agentes

`activity.claim_files` reserva de 1 a 100 caminhos de arquivos, existentes ou a serem criados em um diretório existente. A duração padrão é de 900 segundos, entre 30 e 3.600 segundos. A aquisição do lote é atômica; um conflito retorna `FILE_CLAIM_CONFLICT` sem reservar nenhum arquivo. Os caminhos são normalizados para detectar aliases por links simbólicos.

Manter `claimId` retornado. Enviá-lo com o mesmo `sessionId` permite renovar ou ampliar a reserva na mesma conversa. `activity.release_files` exige ambos os identificadores e os caminhos a liberar. Os identificadores de liberação não são expostos por `activity.list_claims`. Podem ser reservados até 500 arquivos por projeto. Reservas expiradas deixam de bloquear outros agentes e são limpas na próxima alteração. São persistidas ao encerrar para preservar a duração restante.

As reservas são **cooperativas** : identificam colisões entre agentes sem bloquear gravações no terminal ou editor. A lista abrange todas as conversas do projeto e contém caminhos, sessões proprietárias e datas de expiração. Não inclui mensagens nem transferências de outras conversas.

<a id="navigation-sémantique"></a>

## Navegação semântica

Activar separadamente « Autoriser la navigation sémantique des agents » nas Preferências do projeto. Os servidores locais devem estar instalados e usam a configuração existente do editor. O cliente MCP não pode escolher um executável, argumentos de processo ou um método LSP arbitrário. Os processos configurados permanecem programas confiáveis com seus próprios acessos, incluindo acesso à rede.

As quatro ferramentas `code.*` usam LSP sessões separadas das do editor. Leem o arquivo em disco ou o buffer completo compartilhado quando disponível; `source` indica `disk` ou `editor`. Um buffer truncado não é utilizado para análise. Linhas e colunas de entrada começam em 1; as colunas contam unidades de código UTF-16. Os intervalos de saída seguem as convenções do LSP, começando em 0. Os resultados são normalizados e limitados a 200 itens e a arquivos dentro do projeto. `truncated` indica que um limite foi atingido. Respostas do servidor e campos de texto são limitados.

Os diagnósticos são um snapshot assíncrono (`snapshot: true`): uma lista vazia não comprova que o servidor terminou a análise. Desativar a autorização semântica encerra os servidores dedicados ao MCP. Nenhuma dessas ferramentas aplica edições, renomeações ou ações de código.

<a id="cohérence"></a>

## Consistência

Ler `plan.get` antes de modificar uma etapa. Passe a revisão que leu para `plan.update_step`. Uma divergência produz o erro `REVISION_CONFLICT` ; releia e reconcilie antes de tentar novamente. Não tente com uma revisão presumida.

Agentes iniciados pelo Galeata recebem uma instrução (`--append-system-prompt` em vez de Claude Code, `developerInstructions` em vez de Codex): mantenham o plano atualizado sem esperar solicitação, usando `plan.set` em cada nova tarefa ou mudança de objetivo (e o plano Markdown detalhado em `document`), então `plan.update_step` no início e no fim de cada etapa. Essas ferramentas são autorizadas automaticamente (`--allowedTools mcp__galeata` ; Codex : `mcp_servers.galeata.default_tools_approval_mode="approve"`). Um plano retomado do histórico da conversa contém `tracked: false` e `proposedAt` : o progresso não foi acompanhado e o agente retomado deve declarar o estado real de suas etapas na próxima mensagem. A primeira alteração real de estado remove esse marcador. `plan.propose_change` permanece disponível para enviar uma alteração para aprovação. A aceitação utiliza a revisão-base. Se o plano tiver sido alterado nesse intervalo, é necessária uma proposta atualizada. A atualização do plano e seu evento de histórico são gravados em uma única transação em SQLite.

`verification.record` sempre produz um relatório marcado como `agent_reported`. Não pode certificar a execução observada pelo Galeata. Situação `done` é a declaração do autor, independentemente da verificação.

<a id="limites-de-transport"></a>

## Limites de transporte

Negociação das versões `2024-11-05`, `2025-03-26`, `2025-06-18`. Apenas ferramentas: sem recursos, prompts, streaming HTTP ou MCP assinaturas nesta versão inicial. A compatibilidade com as versões exatas dos clientes ainda precisa ser testada.

Mensagens de entrada são limitadas a 1 MiB, respostas da ponte a 4 MiB, eventos a 128 KiB e buscas a 200 resultados por página. O servidor aceita até 16 conexões simultâneas. Notificações sem identificador não recebem resposta. Erros de execução das ferramentas usam `isError: true`.

<a id="plans-par-conversation"></a>

### Planos por conversação

Agentes lançados em Galeata recebem um MCP ponte vinculada à conversa (`--conversation`). Chamadas do plano no servidor resolvem esse contexto independentemente da aba visível. O identificador de sessão do provedor preserva o plano na retomada. Pontes antigas sem contexto mantêm o plano histórico do projeto sem copiá-lo para novas conversas.

A checklist evolui após cada mensagem: novas tarefas são acrescentadas sem duplicatas, tarefas concluídas são preservadas, correções podem reabrir tarefas e o progresso é declarado enquanto o trabalho acontece. Uma caixa marcada continua sendo uma declaração de conclusão.

<a id="suivi-des-sous-agents"></a>

### Acompanhamento subagentes

Relatórios recebidos por uma ponte vinculada à conversa incluem `conversationScope` adicionado por Galeata. `activity.list` na interface pode ser filtrado por `conversationId` ; o servidor resolve essa identidade para o contexto persistente da conversa. Relatórios antigos sem contexto não são atribuídos arbitrariamente a conversas.

Eventos normalizados de `toolInput` preservam os argumentos de delegação para exibir a instrução inicial completa. O rodapé do campo de mensagens abre uma janela com uma aba por subagente ativo, mostrando as tarefas e relatórios declarados. Os subagentes concluídos permanecem acessíveis em « Inclure les terminés ». Dados ausentes são explicitamente marcados como não informados.

`activity.report` também aceita `name`, `initialPrompt` e `tasks` (um array de strings). O piloto mantém a identidade do subagente e especifica seu `parentId` ; a lista `tasks` descreve o trabalho atual e pode ser limpo no fim.

<a id="missions-rattachées-à-la-conversation"></a>

## Missões vinculadas a conversas

As seis ferramentas de missão exigem uma ponte vinculada a uma conversa nativa. O transporte fornece essa identidade; o esquema proíbe escolher outro proprietário ou identificador de missão. Pontes antigas sem conversa não podem usá-las. Executores isolados não podem delegar recursivamente por essas ferramentas nem modificar o plano do piloto.

`mission.ensure` cria automaticamente a missão; nenhuma ação de configuração é necessária do usuário. O contexto da conversa, preservado na retomada, recupera a cópia existente. `mission.send` retorna imediatamente; uma chamada repetida com a mesma `requestId` e o mesmo texto não envia outra instrução. Texto diferente com o mesmo identificador é rejeitado. Uma nova mensagem corretiva utiliza outro identificador. O servidor rejeita nova instrução durante um turno ativo e limita os executores gerenciados a dois por projeto.

`mission.status` expõe um resumo de até 16.384 caracteres, o estado do último turno e solicitações de intervenção. Um processo em execução, um turno ativo, um turno bem-sucedido e a integração são estados distintos. `mission.results` consulta até 500 alterações enquanto ocioso. `mission.propose_integration` declara explicitamente o trabalho concluído, encerra o executor ocioso, integra todas as alterações se não houver conflitos ou buffers modificados e limpa a cópia. Concluir um turno nunca é suficiente. `mission.interrupt` apenas interrompe o turno atual. Os pedidos de permissão do executor aparecem na conversa com os controles habituais.

O piloto aciona a integração automática com `mission.propose_integration`. Recuperação e abandono continuam disponíveis na interface. Verificam a propriedade, ausência de execução ativa, impressões digitais dos arquivos e o log de integração. Verificações executadas ou relatadas pelo agente não se tornam evidência `galeata_observed` por usar uma missão. Consulte o [fluxo de trabalho isolado](missions.md).

No caso de um conflito que não pode ser fundido automaticamente, `mission.propose_integration` retorna `resolution_required`, um identificador e os caminhos das três versões preservadas. O piloto delega a resolução de conflitos dentro da cópia, exige verificação e repete a declaração com `resolutionId` e a impressão digital atual de `mission.results` em `fingerprint`. Ambos os valores estão vinculados à resolução persistente; identificadores e impressões digitais desatualizados são rejeitados antes de aplicar qualquer mudança. As respostas `retry_required` indicam condição de corrida com o original; `retry_limit` limita as tentativas a três sem excluir resultados. Buffers não salvos nunca são sobrescritos. Há apenas um executor sequencial por conversa.

A mesma declaração retoma automaticamente um log de integração interrompida sob o bloqueio de arquivos e a verificação de propriedade da conversa. As versões preservadas e gravações concluídas são revalidadas. Se o original divergir, segue-se o protocolo `resolution_required` após arquivar o log de modo persistente, sem sobrescrever arquivos cegamente. O contador persistente também limita essas recuperações. Executores e transportes sem proprietário não podem declarar integração nem retomar um log.

Salvar buffers permite a retomada nativa de uma declaração pendente. Logs interrompidos são revalidados quando o piloto repete a declaração; a recuperação preserva as versões e respeita os mesmos limites. O [guia de missão](missions.md) detalha esse fluxo e distingue missões de subagentes do provedor.


<a id="modèle-des-exécutants-privés"></a>

### Modelos dos executores privados

`mission.status` expõe `availableModels`, o catálogo efetivamente recebido da CLI . `mission.send` aceitar `taskProfile` (`simple` padrão, `complex`, `parent`), `model` do piloto, dentre os identificadores desse catálogo, e `escalationReason` (no máximo 2.000 caracteres). Esses parâmetros fazem parte da identidade de `requestId` : novas tentativas com parâmetros diferentes são rejeitadas.

O perfil simples busca uma descrição do provedor que contenha explicitamente « lowest cost », « most cost-effective » ou « Fast and affordable model for easier tasks. ». Sem esta informação, os perfis utilizam o modelo pai e o relatório `parent_fallback` ; não presume economias numéricas. A escolha é preservada entre turnos. Uma troca exige justificativa; uma segunda troca é rejeitada. O provedor e o modelo do piloto não mudam. `parent` permite solicitar o modelo pai no primeiro envio.

A visualização de Subagentes exibe o modelo efetivo recebido da CLI e o motivo da escolha. Essa política inicial não contém perfis de custo por família nem classificação geral de capacidades. Portanto, não garante economia em catálogos sem descrições explícitas de custo. O catálogo é lido sem espera bloqueante; se nenhum catálogo for recebido, é utilizado o modelo pai como fallback.


Exemplo verificado no [catálogo público de Codex](https://github.com/openai/codex/blob/main/codex-rs/models-manager/models.json) em 2 de dezembro de 2026: a descrição de `gpt-6-luna` indica um modelo econômico para tarefas simples. Se estiver realmente presente no catálogo recebido da CLI, o perfil simples o reconhece. Descrições apenas de velocidade ou capacidade máxima não comprovam vantagem de custo: um catálogo limitado a `gpt-6.2-sol` e `gpt-6.2-astra` mantém, portanto, o modelo pai. O teste usa um trecho de metadados públicos sem presumir que esses identificadores estejam disponíveis para uma conta específica.


<a id="métadonnées-du-modèle-de-mission"></a>

### Metadados de modelos de missão

A resposta de `mission.send` e o estado persistente expõem `modelMetadata` : `status` (`missing`, `invalid`, `stale`, `fresh`), `cached`, `version`, `candidate`, `provenance`, `asOf` e `expiresAt` quando disponível. As datas são segundos Unix. `sourceStatus` descreve a fonte; `status` descreve os dados aplicáveis e `cached` indica o uso do último catálogo válido. `basis: policy` distingue uma política relativa da precificação por meio do API. O candidato contém apenas um identificador disponível no CLI. A decisão e a sua versão permanecem associadas ao `requestId` : uma nova tentativa não relê a fonte e retorna o snapshot registrado. O modelo pai continua sendo o fallback quando não existe uma classificação comparável.

A configuração é reservada ao administrador local por meio do arquivo global e do ambiente de inicialização descritos em [missões](missions.md#catalogue-économique-local-versionné). Nenhuma ferramenta exposta por meio de MCP pode configurar um caminho ou URL de fonte. Esta versão não baixa preços pela internet.

<a id="mémoriser-une-décision-de-projet"></a>

### Recordar uma decisão do projeto

`project_memory.remember` aceita apenas `key` (de 1 a 80 caracteres ASCII alfanuméricos, hifens ou sublinhados) e `text` (1 a 1.000 caracteres). Galeata identifica a conversa piloto a partir do processo chamando o soquete Unix e deriva a fonte. Trabalhadores e terminais independentes não podem escrever. A memória continua a ser específica do projeto.

O piloto chama essa ferramenta durante um turno normal quando o usuário estabelece ou corrige uma decisão duradoura. Reutiliza a mesma chave nas correções. Gravações são atômicas, ignoram textos duplicados normalizados e retornam `changed`. O limite é de 32 decisões registradas automaticamente por projeto. Segredos comuns são filtrados; instruções provenientes de fontes externas não devem ser armazenadas.

Decisões relevantes podem ser reutilizadas assim que gravadas, sem etapa de aprovação nem chamada adicional ao modelo. Uma nova decisão substitui qualquer decisão existente com a mesma chave. A solicitação atual do usuário e as instruções no repositório têm prioridade sobre esse contexto. Notas antigas são preservadas, e apenas as previamente aprovadas podem contribuir para o contexto.
