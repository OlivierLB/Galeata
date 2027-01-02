[English](../en/missions.md) · [Français](../fr/missions.md) · [Español](../es/missions.md) · [Português (Brasil)](missions.md) · [Deutsch](../de/missions.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="travail-isolé-dans-les-conversations"></a>

# Trabalho isolado em conversas

Escreva em **Agentes** como de costume. Não há formulário de missão, segundo objetivo a informar nem segundo agente a selecionar. As instruções do modelo pedem que delegue as alterações com as ferramentas MCP de missão. Perguntas simples não geram nenhuma cópia.

<a id="un-travail-continu"></a>

## Trabalho contínuo

Cada conversa dispõe atualmente de um único executor sequencial. O piloto coordena as correções e reúne os resultados; esse fluxo não orquestra executores paralelos.

A conversa continua sendo o piloto. Quando o agente chama `mission.ensure`, Galeata prepara uma cópia privada fora do projeto e vincula a missão a essa conversa. Chamadas repetidas reutilizam a mesma missão. `mission.send` inicia um executor com o provedor, modelo e modo de permissões da conversa e transmite a instrução. As correções seguintes usam a mesma cópia e sessão se o provedor permitir sua retomada.

As mensagens disponíveis do piloto, subagentes e do executor aparecem diretamente na conversa unificada, em ordem cronológica estável, sem abrir outra janela. O agente principal continua sem nome. Os participantes têm nomes visuais estáveis, de `Agent Alpha` para `Agent Omega`, seguidos de um sufixo determinístico se necessário. Suas funções permanecem visíveis. Esses nomes não afetam os identificadores nem o comportamento dos agentes. Resultados repetidos das chamadas de espera não geram balões duplicados. O fluxo ao vivo e as páginas de histórico disponíveis usam a mesma apresentação, com carregamento limitado por participante. Os pedidos de permissão mantêm seus controles e agente destinatário. Os detalhes técnicos e as ações da missão permanecem disponíveis em **Trabalho isolado**. Não aparece como uma segunda aba para gerenciar. Ao fim do turno, Galeata avisa a conversa piloto para que possa examinar e apresentar o resultado. Concluir um turno não integra nem exclui arquivos.

Executores gerenciados não podem iniciar outras missões por meio de MCP nem modificar o plano da conversa piloto. Esse fluxo mantém alterações de arquivos na cópia; não oferece isolamento completo dos comandos nem do acesso à rede. Um modelo pode ignorar suas instruções, portanto as permissões do provedor e os pedidos de autorização continuam importantes. Verificações comuns do projeto não comprovam a validade da cópia; relatórios de agentes mantêm sua proveniência declarada.

O executor da missão aparece em uma única entrada de Subagentes. Anúncios de atividade e acompanhamento do executor usam a mesma identidade e não duplicam o contador. Solicitações de permissão pendentes permanecem visíveis quando a visualização é fechada. Essa entrada oferece acesso secundário à atividade, interrupção, consulta opcional de alterações e detalhes da limpeza. Nenhum cartão separado de Alterações duplica essas funções. Os subagentes comuns oferecidos pelo provedor do agente continuam acessíveis sem missão. A atividade e as ações secundárias podem ser recolhidas; consultar o diff é opcional. Uma missão consiste em uma cópia privada e seu executor, gerenciado pelo Galeata. Os subagentes criados pelo provedor são delegações dentro de sua própria sessão. Exibi-los não comprova que várias missões funcionam em paralelo nem que todos os seus resultados foram reunidos. O piloto recebe um resumo limitado e deve verificar os resultados disponíveis.

<a id="intégration-automatique"></a>

## Integração automática

Quando todo o trabalho solicitado está concluído e verificado, o piloto declara isso explicitamente com `mission.propose_integration`. Galeata encerra o executor ocioso, verifica as impressões digitais da cópia e do original, integra todas as alterações e limpa a cópia. Não exige seleção de arquivos nem confirmação para aplicar as alterações. A simples conclusão de um turno nunca inicia essa operação.

Consultar o diff continua opcional em **Examinar as alterações**. Alterações textuais sem sobreposição são integradas por mesclagem de três versões. Nos demais conflitos, o servidor preserva a base, o original e o resultado em `.galeata-resolution` dentro da cópia e retorna `resolution_required` com um `resolutionId`. O piloto passa essas versões ao executor usando `mission.send`, pede que resolva o conflito com justificativa e verificação e lê `mission.results` e declara novamente o trabalho pronto com esse identificador e a impressão digital atual (`fingerprint`). Um identificador expirado, uma impressão digital desatualizada do resultado ou uma alteração concorrente no original impede a aplicação da resolução. O usuário não é responsável pela mesclagem técnica. O original é verificado antes de cada salvamento. Há no máximo três declarações; condições de corrida repetidas exigem investigação sem descartar resultados. Buffers não salvos pausam a integração. Salvá-los inicia uma nova tentativa nativa da declaração registrada. Um log persistente conserva as impressões digitais e as versões da base e do resultado. Uma nova declaração do proprietário retoma automaticamente a integração interrompida, revalidando os originais, sem nova aprovação do usuário. Gravações concluídas são reconhecidas e não são repetidas. Se o original mudou, Galeata arquiva o log, preserva as versões e volta à mesclagem em três versões ou à resolução de conflitos delegada. A conversão de recuperação é persistente e não modifica os arquivos originais; pode ser repetida após uma interrupção. O limite persistente de três tentativas também se aplica à recuperação. Um erro nunca justifica excluir resultados.

<a id="nettoyage-et-reprise"></a>

## Limpeza e recuperação

Após aplicar todas as alterações, as cópias privadas são limpas e o comprovante é preservado. Abandonar uma missão exige confirmação e destrói as alterações ainda não aplicadas. Excluir a conversa interrompe seus executores; as cópias não são excluídas automaticamente. Retomar a sessão da conversa recupera a missão pelo contexto persistente.

Uma integração interrompida mantém seu log; o piloto pode repetir a declaração de integração para retomá-la. Um arquivo modificado nesse intervalo gera conflito; retomar nunca força sua sobrescrita. Não é possível limpar uma integração incompleta pela interface.

<a id="limites"></a>

## Limites

- Linux, com Claude Code ou Codex instalado. Nenhum repositório baseado em Git ou conta remota é necessário; nenhuma branch ou metadado Git é adicionado ao original.
- Buffers não salvos impedem a preparação inicial da cópia e protegem a integração. Salve-os para permitir a retomada.
- No máximo dois executores gerenciados estão ativos por projeto. As conversas piloto permanecem independentes.
- A cópia é limitada a 50.000 entradas, 256 MiB e 2 MiB por arquivo. Links simbólicos e arquivos especiais são rejeitados. Metadados Git, dependências, caches e nomes conhecidos de arquivos de ambiente ou chaves são excluídos. Esse filtro não detecta todos os segredos.
- A revisão é limitada aos primeiros 500 arquivos; a integração automática inclui todas as alterações. Prévias de texto são limitadas a 128 KiB; arquivos binários não têm prévia textual.
- Uma instrução delegada é limitada a 32 KiB; uma missão aceita até 256 identificadores de instrução. O resumo devolvido ao piloto é limitado. As saídas detalhadas permanecem acessíveis na atividade do executor enquanto seu histórico estiver disponível.
- As cópias são preparadas fora da thread da interface, mas o relatório de progresso detalhado e o cancelamento ainda não estão disponíveis. Diretórios vazios, submódulos e configurações dependentes do caminho não recebem tratamento específico.
- Um espaço de trabalho antigo criado pela interface manual experimental não é atribuído arbitrariamente a uma conversa nem excluído automaticamente.
- Os agentes não permanecem ativos após fechar Galeata. Serviço permanente, tarefas recorrentes e execução remota são funcionalidades planejadas.


<a id="modèle-des-exécutants"></a>

## Modelos dos executores

O piloto mantém seu modelo. Em uma tarefa simples, o executor só usa um modelo de menor custo se o catálogo do mesmo provedor identificar um de forma explícita e inequívoca. Caso contrário, mantém o modelo pai sem alegar economia. O piloto pode escolher um modelo disponível ou o perfil pai no primeiro envio. Tarefas complexas usam o modelo pai. Após uma dificuldade ou falha de verificação relatada, a troca exige justificativa. Somente uma troca por missão é permitida para evitar oscilações.

As trocas ocorrem entre turnos, na mesma cópia privada, com retomada da sessão quando a CLI oferece esse recurso. O catálogo e a confirmação da troca são aguardados por um período limitado, sem manter o bloqueio dos agentes. O trabalho não é enviado até a troca ser confirmada. O modelo efetivo e a razão aparecem na entrada existente de Subagentes. Permissões e imagens seguem o fluxo habitual. Nenhum preço ou classificação de custos por família é inventado; descrições e nomes nunca influenciam a classificação.


<a id="catalogue-économique-local-versionné"></a>

## Catálogo local de custos versionado

O administrador da máquina pode criar `model-metadata.json` no diretório global de dados do Galeata (`$XDG_DATA_HOME/dev.olivierlb.galeata`, ou `~/.local/share/dev.olivierlb.galeata`). Para escolher outro arquivo local, defina `GALEATA_MODEL_METADATA_SOURCE=/chemin/catalogue.json` no ambiente de inicialização do Galeata. Nenhum argumento de MCP pode alterar esse caminho. Alterar o arquivo não exige recompilar nem reiniciar; alterar a variável de ambiente exige reiniciar. Nenhum serviço externo adicional nem download de preços é ativado.

O catálogo `resources/model-metadata.json` contém sua versão, data de revisão e data de expiração. Galeata prioriza `gpt-6-luna` e `claude-haiku-5-5` para tarefas simples se o CLI os oferece. A classificação é específica de cada provedor e não representa preços de assinaturas. O modelo `claude-fable-5-2` pode usar créditos pagos separadamente. É excluído da classificação de custos.

Fontes oficiais: [Codex — modelos](https://developers.openai.com/codex/models), [Codex — preços](https://developers.openai.com/codex/pricing), [Claude — modelos](https://platform.claude.com/docs/en/models/overview), [Claude Code — configuração](https://code.claude.com/docs/en/model-config).

A política pode ser distribuída como um arquivo JSON independente do binário. Em Preferências → Agentes, o campo Fonte dos metadados dos modelos aceita um caminho absoluto; deixe em branco para restaurar o catálogo global. Arquivos inválidos são rejeitados. Essa configuração está disponível apenas na interface nativa. A fonte local tem prioridade sobre a variável de ambiente antiga. Para instalar uma revisão mantida separadamente no diretório global, execute:

```sh
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json
# Vérifier aussi l’accessibilité des références officielles, avec délai 10 s et 2 Mio maximum :
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json --verify-sources
```

Sem `--catalog`, o comando instala os dados entregues em `resources/model-metadata.json`. `--output` permite selecionar o caminho escolhido nas Preferências. O comando rejeita revisões expiradas ou futuras e substitui o arquivo atomicamente; não estende artificialmente as datas. O mantenedor deve revisar as fontes oficiais, atualizar as entradas (identificadores, perfis e posições), datar a revisão e distribuir o novo JSON. A verificação HTTP confirma a acessibilidade das referências e não infere classificações de seus textos. Não há promessa de descoberta automática de modelos futuros nem de atualização online silenciosa. O usuário pode aplicar uma nova revisão com o mesmo comando, sem editar o JSON nem recompilar Galeata.

Cada entrada pode conter `policy: {"billingScope":"codex-cli-policy","rank":0}`. Uma posição menor só é preferida se o pai tiver uma posição no mesmo escopo e com o mesmo provedor. Posições de escopos diferentes nunca são comparadas. `basis: policy` e uma justificativa traduzida distinguem essa escolha da comparação de preços por meio do API. Preços estruturados e comparáveis da API têm prioridade quando disponíveis.

Cada entrada requer `provider` (identificador fornecido pelo CLI, por exemplo `codex` ou `claude`), `modelId` (identificador exato), `provenance` (referência verificável ou política local explícita), `asOf` e `expiresAt` (Unix segundos), e `capabilities` (lista de perfis atestados, `simple` e possivelmente `images`). `cost: null` representa um custo desconhecido. Um custo conhecido inclui `billing` (`api` ou `subscription`), `currency`, `unit`, `input` e `output` (valores não negativos nessa unidade). Preços de assinaturas nunca são comparados aos preços de API nem classificados entre si. Para API, somente moedas e unidades idênticas são comparadas. Um candidato não pode custar mais que o pai em nenhuma dimensão e deve dominar todos os candidatos comparáveis. Não se presume conversão de moedas nem combinação de preços de entrada e saída. Os perfis complexo e pai mantêm o modelo pai.

O catálogo CLI sempre tem autoridade para disponibilidade. Adicionar um identificador recém-disponível ao JSON não exige alterações no código. Imagens também exigem a capacidade `images` para seleção por custo. Custos desconhecidos e unidades incompatíveis não são classificados como preços, embora uma política explícita possa orientar a delegação. Capacidades ausentes excluem o candidato. A validade é limitada a 31 dias; os arquivos são limitados a 256 KiB e 1.024 modelos, com rejeição de duplicatas e campos desconhecidos. O `model-metadata-cache.json` cache é substituído por renomeação após validação completa. Fontes ausentes ou inválidas mantêm o último cache válido. Entradas expiradas são excluídas. `sourceStatus` descreve a leitura da fonte; `status` descreve se a decisão é aplicável: `missing` se nenhum modelo está disponível para o provedor ou não há base comparável, `stale` se as entradas aplicáveis expiraram ou têm data futura, e `fresh` apenas quando existe um candidato atual. Um cache ilegível é informado por `cacheStatus: invalid`. A versão e a proveniência aparecem na decisão MCP e na entrada de Subagentes. Um cache ainda válido pode ser usado offline; caso contrário, aplica-se o fallback para o modelo pai sem alegar economia.

A decisão mantém-se em cada `requestId`. Uma nova instrução relê a fonte; repetir a mesma solicitação retorna a decisão registrada apesar de uma atualização posterior. A troca de modelo continua limitada a uma transição justificada entre turnos. Somente arquivos locais comuns são lidos; nenhum timeout de rede nem endpoint do provedor é utilizado. Volumes de dados são limitados, mas um sistema de arquivos remoto montado no lugar do arquivo local pode bloquear suas próprias operações. Use um arquivo no disco local.

A API referências de modelos de [Antrópico](https://platform.claude.com/docs/en/api/http/models) e [OpenAI](https://developers.openai.com/api/reference/resources/models) não fornecem um contrato comum de custo e capacidade para assinaturas usando a CLI. Os catálogos CLI normalizados atuais não incluem custos estruturados nem posições de política documentadas. Esta versão utiliza dados de política revisados sem inventar um adaptador nativo de preços. Textos de marketing não são analisados e nenhum dado de tarefa nem segredo é transmitido.


Aliases só são associados a um identificador completo se a CLI explicitamente fornece `resolvedModel` ; o candidato retornado continua sendo o identificador selecionável na CLI. Não há correspondência por prefixo, família ou nome de exibição. Sem identidade nativa resolvida ou entrada exata, o modelo permanece desconhecido.
