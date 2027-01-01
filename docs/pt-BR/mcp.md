[English](../en/mcp.md) · [Français](../fr/mcp.md) · [Español](../es/mcp.md) · [Português (Brasil)](mcp.md) · [Deutsch](../de/mcp.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="mcp-interne"></a>

# MCP Interno

<a id="connexion"></a>

## Ligação

O binário `galeata-mcp` fala JSON- RPC MCP no stdin/stdout, com uma mensagem JSON por linha. Envia chamadas para o soquete Unix do processo GaleataOs diagnósticos vão para stderr.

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

A configuração real é visível nas preferências. Agentes lançados desde Galeata receber a sua configuração de argumento: `-c mcp_servers.galeata…` em vez de Codex, `--mcp-config` em vez de Claude Code. As configurações globais do usuário não são reescritas. Uma sessão lançada antes de uma reinicialização deve ser reiniciada do IDE para receber o novo socket.

O socket está em um diretório de moda `0700` e tem o modo `0600`. Um gateway está ligado ao identificador do projeto. Ela recusa chamadas se o arquivo ativo tiver mudado. O IDE proíbe a alteração do projeto enquanto os terminais estiverem em andamento.

<a id="contrat-initial"></a>

## Contrato inicial

| Ferramenta                    | Argumentos essenciais                                               | Resultado                                             |
| ------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------- |
| `mission.ensure` | `objective`, `criteria?` | Criar ou recuperar a missão da conversa |
| `mission.send` | `requestId`, `text` | Envie uma instrução ou correção para o mesmo performer |
| `mission.interrupt` | Nenhum | Interrompe a vez do trabalhador sem excluir seus arquivos |
| `mission.status` | Nenhum | Missão, estatuto e resumo limitado; `null` se ausente |
| `mission.results` | Nenhum | Arquivos modificados e pegada de diário, sem aplicação |
| `mission.propose_integration` | `resolutionId?`, `fingerprint?` | Declara trabalho pronto, integra todas as mudanças seguras e limpa a cópia |
| `checks.status` | Nenhum | Controles, declarações e indicadores existentes `stale` |
| `checks.output` | `id`, `checkId` | Produção limitada de um controle existente |
| `activity.list` | `limit?`, `offset?`, `kind?`, `sessionId?` | `items`, `nextOffset`, limitado à conversa |
| `session.get_handoff` | `sessionId?` | Último handoff conversação ou `null` |
| `editor.get_context` | `includeContent?` | Contexto partilhado ou `shared: false` |
| `plan.patch` | `revision`, `operations`, `objective?`, `document?` | Plano atómico modificado |
| `activity.claim_files` | `sessionId`, `paths`, `ttlSeconds?`, `claimId?` | ID de reserva temporária e renovação |
| `activity.release_files` | `sessionId`, `paths`, `claimId` | Lançamento de arquivos desta reserva |
| `activity.list_claims` | Nenhum | Reservas activas do projeto, sem ID de lançamento |
| `code.symbols` | `path`, `query?` | Símbolos de arquivo, ou pesquisar no projeto com `query` |
| `code.definition` | `path`, `line`, `column` | Configurações do projeto |
| `code.references` | `path`, `line`, `column`, `includeDeclaration?` | Referências no projeto |
| `code.diagnostics` | `path` | Diagnóstico imediato disponível |
| `workspace.search_files` | `query`, `offset?`                                                 | `items`, `nextOffset`                                |
| `workspace.search_text`  | `query`, `offset?`                                                 | Arquivo, linha, texto e página seguinte              |
| `workspace.get_context`  | Nenhum                                                              | Projeto, Git, plano, AGENTS.md / CLAUDE.md na raiz |
| `git.get_status`         | Nenhum                                                              | Alterações de ramo e locais                        |
| `git.get_diff`           | `path`, `staged?`                                                  | Versão original/modificada e patch                 |
| `plan.get`               | Nenhum                                                              | Objectivo, etapas e revisão                         |
| `plan.update_step`       | `revision`, `id`, `status`, `note?`                                | Novo plano                                         |
| `plan.set`               | `revision`, `objective`, `steps`, `document?`                      | Novo plano (passos inalterados mantêm o seu estado)   |
| `plan.propose_change`    | `revision`, `reason`, `objective`, `steps`                         | Proposta a considerar na atividade               |
| `activity.report`        | `message`, `sessionId`, `status`, `parentId?`, `files?`, `stepId?` | Evento Datado                                       |
| `verification.record`    | `message`, `command`, `exitCode`, `stepId?`, `sessionId?`          | Relatório declarado                                      |
| `session.save_handoff`   | `message`, `sessionId`, `nextAction`, `stepId?`                    | Transição continuada                                  |
| `ui.open_file`           | `path`, `line?`                                                    | Exibe o pedido                                  |
| `ui.show_diff`           | `path`, `staged?`                                                  | Exibe o pedido                                  |

Os estados de estágio são `pending`, `in_progress`, `blocked`, `done`Estado de atividade `running`, `blocked`, `done`Utilização da investigação `rg` e leituras Git usar `git`, com argumentos estruturados e execução limitada. Ferramentas `code.*` pode iniciar os servidores de idioma permitidos nas preferências do projeto. Não existe nenhuma ferramenta para push Git, uma escrita arbitrária no projeto original, um lançamento de terminal ou acesso ao cofre tokens. As ferramentas da missão permitem cópia privada e execução do agente nesta cópia, sujeito à permissão do fornecedor. Os limites são detalhados em [guia de segurança](security.md) e fluxos de dados na [política de privacidade](privacy.md).

<a id="annotations-des-outils"></a>

### Anotações de ferramentas

Cada ferramenta declara explicitamente os quatro booleanos do [especificação MCP](https://modelcontextprotocol.io/specification/2025-06-18/schema#toolannotations) :

| Ferramentas | `readOnlyHint` | `destructiveHint` | `idempotentHint` | `openWorldHint` |
| --- | --- | --- | --- | --- |
| `mission.status`, `mission.results`, `workspace.search_files`, `workspace.search_text`, `workspace.get_context`, `git.get_status`, `git.get_diff`, `plan.get`, `checks.status`, `checks.output`, `activity.list`, `session.get_handoff`, `editor.get_context`, `activity.list_claims` | `true` | `false` | `true` | `false` |
| `plan.set`, `plan.update_step`, `plan.patch`, `activity.claim_files`, `activity.release_files` | `false` | `true` | `false` | `false` |
| `mission.ensure`, `mission.interrupt`, `plan.propose_change`, `activity.report`, `verification.record`, `session.save_handoff`, `ui.open_file`, `ui.show_diff` | `false` | `false` | `false` | `false` |
| `mission.send` | `false` | `false` | `false` | `true` |
| `code.symbols`, `code.definition`, `code.references`, `code.diagnostics` | `false` | `false` | `false` | `true` |

`mission.propose_integration` É uma escrita destrutiva (`readOnlyHint: false`, `destructiveHint: true`, `idempotentHint: false`). Alterações no plano e reservas podem substituir os dados existentes. Outros itens adicionam um evento ou solicitam uma exibição. Ferramentas semânticas podem iniciar um processo configurado e transmitir um documento para ele, de modo que eles não são anunciados como leituras sem efeitos ou como um ambiente fechado. Estas anotações descrevem os efeitos; os controles de acesso permanecem aplicados pelo servidor.

<a id="contrôles-activités-et-reprise"></a>

## Controles, atividades e recuperação

`checks.status` e `checks.output` Consultar apenas os controles já lançados desde o EID. As últimas oito execuções estão disponíveis; as saídas preservadas são limitadas a 16 Kio por controle. `stale` indica que uma mudança ou reinicialização do projeto torna o resultado pré-contexto atual. Estas ferramentas não criam provas `galeata_observed` e não executar um comando. Uma saída pode conter os textos produzidos pelo seu programa: o cliente MCP e o seu fornecedor pode acessá-lo.

`activity.list` filtrar a conversa antes da paginação: 20 eventos padrão, 50 máximo, resposta limitada a 256 Kio. `nextOffset` permite que você continue lendo. Para os grandes eventos do plano, `data.truncated: true` substitui detalhes; consulte `plan.get` para o plano actual. `session.get_handoff` procurar diretamente a última entrega, mesmo que mais de 100 eventos tenham sido registrados desde então. Ele não está a ler outra conversa. Pontes antigas sem conversa só consultam o contexto histórico do projeto.

<a id="partager-le-contexte-éditeur"></a>

## Compartilhar o Contexto do Editor

In **Preferências → Geral → Contexto do agente**, ativar « Partager le contexte éditeur avec les agents » para o projeto atual. Esta opção está desactivada por omissão, armazenada localmente e reservada para a interface. A MCP não pode ativar.

`editor.get_context` Retorna o arquivo ativo, os metadados do buffer e o intervalo selecionado. Com `includeContent: true`inclui também o texto dos buffers e seleção, incluindo alterações não registradas. Não são publicados mais de 20 buffers, com prioridade para o arquivo ativo e, em seguida, para os arquivos modificados: 16.000 UTF-16 unidades por buffer, 32.000 no total e 4.000 para seleção. `truncated` relata os limites alcançados. Infraestrutura recusa publicações superiores a 256 Kio e estradas fora do projeto. Sem publicação por 30 segundos, a resposta indica `available: false` ; Uma atualização ocorre a cada 10 segundos e após as mudanças do editor. O conteúdo não está registado em SQLite. Desactivar a compartilhamento de infra- estrutura clara instantânea.

<a id="modifier-le-plan-sans-le-renvoyer-entièrement"></a>

## Editar plano sem devolvê-lo inteiramente

`plan.patch` Aceita de 1 a 100 operações, aplicadas na sua ordem:

- `add` : `id`, `title`, possivelmente `status`, `note`, `beforeId`.
- `update` : `id`, então campos `title`, `status` ou `note` a alterar.
- `move` : `id`com `beforeId` inserir antes de outro passo; coloque no final.
- `remove` : `id` apagar explicitamente, incluindo um passo completo, se desejado.

```json
{"revision":5,"operations":[{"op":"add","id":"tests","title":"Vérifier le correctif"},{"op":"update","id":"lecture","status":"done"},{"op":"move","id":"tests","beforeId":"livraison"}]}
```

Os campos não visados e históricos das outras etapas são mantidos. Uma operação inválida cancela todo o lote, sem evento adicionado ou revisão consumida. Uma revisão desatualizada produz `REVISION_CONFLICT` ; Leia novamente antes de tentar novamente.

<a id="réserver-des-fichiers-entre-agents"></a>

## Reservar arquivos entre agentes

`activity.claim_files` reserva de 1 a 100 caminhos de arquivos, existentes ou a serem criados em uma pasta existente. A duração é de 900 segundos por padrão, entre 30 e 3.600 segundos. A aquisição do lote é atômica; um conflito retorna `FILE_CLAIM_CONFLICT` Sem reserva parcial. Caminhos são padronizados para também detectar aliases por link simbólico.

Manter `claimId` Despedida. Passa-o com o mesmo `sessionId` permite renovar ou estender a reserva na mesma conversa. `activity.release_files` exige esses dois identificadores e os caminhos a serem liberados. IDs de liberação não são expostos por `activity.list_claims`. Até 500 arquivos são reservados para cada projeto; reservas expiradas param de bloquear outros agentes e são limpos na próxima transferência. Eles permanecem fechados para manter sua duração restante.

As reservas são **cooperativas** Relatam uma colisão entre agentes, sem bloquear os scripts do terminal ou editor. A lista abrange todas as conversas no projeto e contém caminhos, sessões proprietárias e datas de validade. Não contém mensagens ou handoffs outras conversas.

<a id="navigation-sémantique"></a>

## Navegação semântica

Activar separadamente « Autoriser la navigation sémantique des agents » nas preferências do projeto. Os servidores locais devem ser instalados e sua configuração permanece a do editor. O cliente MCP não seleciona um executável, argumentos de processo ou método LSP Arbitrário. Processos configurados permanecem programas confiáveis com seu próprio acesso, incluindo rede.

As quatro ferramentas `code.*` usar sessões LSP separado dos do editor. Eles lêem o arquivo no disco, ou um buffer compartilhado completo quando disponível; `source` indica `disk` ou `editor`. Um tampão truncado não é usado para análise. As linhas de entrada e colunas começam em 1, as colunas seguem UTF-16; as praias de saída mantêm as convenções LSP, de 0. Os resultados são padronizados, limitados a 200 itens e arquivos de projeto. `truncated` Comunique um limite alcançado. As respostas do servidor e os campos de texto são limitados.

O diagnóstico é um instantâneo assíncrono (`snapshot: true`) : uma lista vazia não prova que o servidor tenha completado sua análise. Desactivar a autorização semântica para os servidores dedicados MCP. Nenhuma dessas ferramentas aplica uma ação de mudança, renomeação ou código.

<a id="cohérence"></a>

## Coerência

Ler `plan.get` antes de mudar um passo. Passar a revisão lida para `plan.update_step`Um desvio produz um erro `REVISION_CONFLICT` ; Leia e concilie antes de tentar novamente. Não tente novamente com uma revisão adivinhada.

Agentes lançados desde Galeata receber instruções (`--append-system-prompt` em vez de Claude Code, `developerInstructions` em vez de Codex) : manter o plano actualizado sem ser solicitado, `plan.set` cada nova tarefa ou mudança de objetivo (e plano de redução detalhado em `document`), então `plan.update_step` no início e no fim de cada etapa. Estas ferramentas são automaticamente autorizadas (`--allowedTools mcp__galeata` ; Codex : `mcp_servers.galeata.default_tools_approval_mode="approve"`). Um plano retirado da história de uma conversa `tracked: false` e `proposedAt` : o seu progresso não foi seguido, e o agente tomado deve indicar o estado real das etapas na sua mensagem seguinte. A primeira mudança de estado real remove este marcador. `plan.propose_change` permanece disponível para apresentar uma alteração para validação. A sua aceitação utiliza a sua revisão de base: se o plano evoluiu entretanto, é necessária uma proposta actualizada. A atualização do plano e seu evento histórico são escritos na mesma transação SQLite.

`verification.record` produz sempre um relatório `agent_reported`. Não pode certificar um desempenho observado por Galeata. Situação `done` é uma declaração do autor, independente dos cheques.

<a id="limites-de-transport"></a>

## Limites de transporte

Negociação das versões `2024-11-05`, `2025-03-26`, `2025-06-18`. Apenas ferramentas: sem recursos, streaming rápido, HTTP ou assinaturas MCP na primeira versão. A compatibilidade com as versões exatas do cliente continua a ser testada.

Mensagens de entrada limitadas a 1 Mio, respostas de gateway a 4 Mio, eventos a 128 Kio, busca 200 resultados por página. O servidor aceita até 16 conexões simultâneas. Notificações sem identificação não são respondidas. Utilização de erros de execução de ferramentas `isError: true`.

<a id="plans-par-conversation"></a>

### Planos por conversação

Agentes lançados em Galeata receber uma ponte MCP relativa à sua conversação (`--conversation`). As chamadas de plano são resolvidas do lado do servidor para este contexto, independentemente da aba exibida. O plano é mantido na retomada com o identificador de sessão do fornecedor. Os antigos gateways sem contexto mantêm o plano histórico do projeto, sem copiá-lo nas novas conversas.

A lista de verificação evolui após cada mensagem: adicionando novas tarefas sem duplicatas, preservando tarefas concluídas, reabrindo correções e progredindo declaradas durante o trabalho. Uma caixa de verificação continua a ser uma declaração de realização.

<a id="suivi-des-sous-agents"></a>

### Seguimento subagents

As declarações recebidas através de um portal de conversação `conversationScope` adicionado por Galeata. `activity.list` o lado da interface pode ser filtrado por `conversationId` ; esta identidade é resolvida do lado do servidor para o contexto persistente da conversa. Ex-declarações sem contexto não são arbitrariamente atribuídas a uma conversa.

Eventos normalizados `toolInput` Manter os argumentos das delegações para apresentar as instruções completas originais. O pé do campo de mensagem abre uma janela com uma aba por sub- agente ativo, suas tarefas declaradas e relatórios. Os acabamentos permanecem acessíveis com « Inclure les terminés »Os dados em falta continuam a ser reportados como não transmitidos.

`activity.report` também aceita `name`, `initialPrompt` e `tasks` (Quadro de textos). O piloto mantém a identidade do sub-agente e indica a sua identidade `parentId` ; a lista `tasks` descreve seu trabalho em andamento e pode ser esvaziado no final.

<a id="missions-rattachées-à-la-conversation"></a>

## Missões relacionadas com a conversação

As seis ferramentas da missão requerem uma ponte ligada a uma conversa nativa. Transporte fornece esta identidade: o esquema proíbe a escolha de outro proprietário ou outro identificador de missão. Os gateways históricos sem conversação não os podem usar. Os intérpretes isolados não podem delegar recursivamente através destas ferramentas, nem podem modificar o plano do piloto.

`mission.ensure` é o ponto de criação automático: nenhuma ação de preparação é solicitada ao usuário. O contexto da conversa, preservado durante sua retomada, encontra sua cópia existente. `mission.send` retorna imediatamente; uma chamada repetida com a mesma `requestId` e o mesmo texto não envia uma segunda instrução. Um texto diferente com este identificador é recusado. Uma nova mensagem de correção usa um novo identificador. O servidor recusa uma nova instrução durante um turno ativo e limita o tempo de execução para dois por projeto.

`mission.status` apresenta um resumo de não mais de 16.384 caracteres, o status da última rodada e os pedidos de intervenção. É preciso fazer uma distinção entre processos vivos, turnos ativos, turnos bem sucedidos e integração. `mission.results` Não consulte mais de 500 alterações ao repouso. `mission.propose_integration` declara explicitamente o fim do trabalho, para um performer em repouso, integra todas as alterações sem conflito ou buffers modificados, e então limpa a cópia. Um truque acabado nunca é suficiente. `mission.interrupt` Apenas pare a curva atual. Os pedidos de autorização da parte executora são apresentados na conversa com os controles habituais.

A integração automática é desencadeada pelo condutor com `mission.propose_integration`. Recuperação e abandono permanecem disponíveis na interface. Verificam o proprietário, a ausência de execução activa, as impressões digitais dos arquivos e o registo de integração. Os controles efectuados ou comunicados pelo agente não se tornam provas `galeata_observed` pelo uso de missões. Ver [caminho de trabalho isolado](missions.md).

No caso de um conflito que não pode ser fundido automaticamente, `mission.propose_integration` Voltar `resolution_required`, um identificador e caminhos das três versões retidas. O piloto delega a sua resolução na cópia, requer verificações e renova a declaração com `resolutionId` e a corrente `mission.results` em `fingerprint`. Ambos os valores estão relacionados com resolução persistente; identificadores e impressões digitais expirados devem ser recusados antes de qualquer pedido. As respostas `retry_required` comunicar uma corrida com o original; `retry_limit` limitar as tentativas a três, sem excluir resultados. Tampões não gravados nunca são esmagados. Apenas um performer sequencial está disponível por conversa.

A mesma instrução retoma automaticamente um log interrompido, sob os controles do proprietário do arquivo lock e conversação. As versões salvas e entradas já feitas são revalidadas. Uma divergência original leva ao protocolo `resolution_required` após arquivamento a longo prazo do jornal, sem substituição cega. O contador persistente também limita essas coberturas. Performers e transportes sem proprietário não podem declarar integração ou retomar um jornal.

O backup do buffer permite a recuperação nativa de uma declaração pendente. Os jornais interrompidos são revalidados em uma nova declaração piloto; o currículo mantém as versões e respeita os mesmos limites. A [guia de missão](missions.md) detalha esta viagem e distingue missões e subagents O fornecedor.


<a id="modèle-des-exécutants-privés"></a>

### Modelo de intérpretes privados

`mission.status` Prova `availableModels`o catálogo efectivamente recebido de CLI O piloto. `mission.send` aceitar `taskProfile` (`simple` padrão, `complex`, `parent`), `model` entre os identificadores deste catálogo e `escalationReason` (até 2.000 caracteres). Estes parâmetros contribuem para a identidade de `requestId` : uma repetição diferente é recusada.

O perfil simples procura uma descrição do fornecedor contendo explicitamente « lowest cost », « most cost-effective » ou « Fast and affordable model for easier tasks. ». Sem esta informação, os perfis utilizam o modelo pai e o relatório `parent_fallback` ; Nenhuma poupança quantificada é assumida. A escolha permanece entre as torres. Uma transição requer justificação e uma segunda transição é recusada. O fornecedor e o modelo piloto não mudam. `parent` permite solicitar o modelo pai no primeiro envio.

A Vista de Subagente exibe o modelo real recebido de CLI e a razão da escolha. Esta primeira política não tem perfis económicos por família nem uma classificação geral de capacidade. Por conseguinte, não garante uma economia com catálogos sem descrições económicas explícitas. O catálogo é lido sem bloquear a espera; Se não for recebido nenhum catálogo, é utilizada a retirada dos pais.


Exemplo verificado no [catálogo público Codex](https://github.com/openai/codex/blob/main/codex-rs/models-manager/models.json) 2 de dezembro de 2026: a descrição de `gpt-6-luna` indica um modelo acessível para tarefas simples. Se estiver efectivamente presente no catálogo recebido de CLI, o simples perfil o reconhece. As descrições da velocidade ou da capacidade máxima não são suficientes para estabelecer uma vantagem económica: um catálogo limitado a `gpt-6.2-sol` e `gpt-6.2-astra` Fica com o pai. O teste utiliza um extrato dos metadados públicos, sem assumir a disponibilidade desses identificadores em uma determinada conta.


<a id="métadonnées-du-modèle-de-mission"></a>

### Metadados do modelo de missão

A `mission.send` e estado persistente `modelMetadata` : `status` (`missing`, `invalid`, `stale`, `fresh`), `cached`, `version`, `candidate`, `provenance`, `asOf` e `expiresAt` Se disponível. As datas são Unix segundos. `sourceStatus` descreve a fonte; `status` descreve os dados aplicáveis e `cached` indica a utilização do último catálogo válido. `basis: policy` separa uma política pautal relativa API. O candidato contém apenas um ID disponível no CLI. A decisão e a sua versão permanecem associadas ao `requestId` : uma repetição não lê a fonte e retorna seu instantâneo. O modelo pai permanece o declínio sem classificação comparável.

A configuração é reservada para o administrador local através do arquivo global e ambiente de lançamento descrito em [missões](missions.md#catalogue-économique-local-versionné). Sem ferramentas MCP não configura um caminho de origem ou URL. Esta versão não baixa nenhum preço online.

<a id="mémoriser-une-décision-de-projet"></a>

### Recordar uma decisão do projeto

`project_memory.remember` aceitar apenas `key` (1 a 80 caracteres alfanuméricos ASCII, traços ou acentos) e `text` (1 a 1.000 caracteres). Galeata identifica a conversa piloto a partir do processo chamando o soquete Unix e deriva a fonte. Trabalhadores e terminais independentes não podem escrever. A memória continua a ser específica do projeto.

O piloto chama esta ferramenta para uma volta normal quando uma decisão sustentável é tomada ou corrigida pelo usuário. Ele reutiliza a mesma chave para uma correção. A escrita é atómica, ignora duplicações de texto padrão e retorna `changed`. O limite é 32 decisões automáticas por projeto. Segredos comuns são filtrados e instruções de fontes externas não devem ser armazenadas.

As decisões relevantes são reutilizáveis logo que sejam escritas, sem validação ou chamada adicional ao modelo. Uma nova decisão substitui a da mesma chave. Necessidade atual do usuário e instruções do usuário repository acima deste contexto. As notas antigas são mantidas e apenas as já aprovadas podem contribuir para o contexto.
