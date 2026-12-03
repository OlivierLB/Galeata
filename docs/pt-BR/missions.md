[English](../en/missions.md) · [Français](../fr/missions.md) · [Español](../es/missions.md) · [Português (Brasil)](missions.md) · [Deutsch](../de/missions.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="travail-isolé-dans-les-conversations"></a>

# Trabalho isolado em conversas

Escreva em **Agentes** Como sempre. Não há nenhuma forma de missão, segundo objetivo ou segundo agente a escolher. As instruções fornecidas ao modelo pedem-lhe para delegar as alterações com as ferramentas MCP Missão. Perguntas simples não preparam cópias.

<a id="un-travail-continu"></a>

## Trabalho contínuo

Uma conversa atualmente tem apenas um performer sequencial. O piloto organiza as correções e reúne os resultados; Esta rota não é um orquestrador de trabalhadores paralelos.

A conversa continua a ser o piloto. Quando o agente chama `mission.ensure`, Galeata Prepare uma cópia privada do projeto e ligue a missão a esta conversa. Chamadas repetidas estão reutilizando esta missão. `mission.send` lança um performer com o mesmo provedor, modelo e modo de permissão de conversação, e então transmite a instrução para ele. As seguintes correções continuam na mesma cópia e sessão quando o fornecedor permite sua retomada.

As mensagens disponíveis do piloto, subagents e executores leram diretamente no fio global, em uma ordem cronológica estável, sem abrir uma janela dedicada. O director continua sem nome. Os participantes têm nomes visuais estáveis, `Agent Alpha` para `Agent Omega`, então um sufixo determinístico se necessário ; seu papel permanece visível. Estes nomes não alteram os identificadores ou o funcionamento dos agentes. Os resultados repetidos das chamadas de espera não criam novas bolhas. O fluxo direto e as páginas históricas disponíveis compartilham esta apresentação, com uma carga limitada por participante. Os pedidos de autorização devem manter os seus controles e o seu mandatário receptor. Os pormenores técnicos e as ações da missão permanecem acessíveis no âmbito **Trabalhos isolados**. Não aparece como uma segunda aba para administrar. No final da sua vez, Galeata adverte a conversa piloto para que ela possa examinar e apresentar o resultado. Uma volta completa não integra ou apaga arquivos.

Performers gerenciados não podem lançar outras missões MCP ou modificar o plano da conversa piloto. As alterações do arquivo permanecem na cópia por este caminho; Isto não constitui um confinamento completo de comandos ou acesso à rede. Um modelo pode ignorar suas instruções: os direitos do fornecedor e os pedidos de autorização permanecem importantes. Os controles comuns do projeto não comprovam a validade da cópia; os relatórios do agente mantêm sua origem declarada.

A missão de desempenho aparece numa única entrada de Sub-Agentes. Anúncios de atividade e rastreamento deste artista compartilham a mesma identidade e não dobram o contador. As autorizações pendentes permanecem visíveis quando a visualização é fechada. Esta entrada fornece acesso secundário à atividade, interrupção, alterações opcionais e detalhes de limpeza; Nenhuma carta de mudança autônoma repete este trabalho. A subagents Os fornecedores regulares permanecem acessíveis sem missão. Atividade e ações secundárias são dobráveis; o diff permanece uma consulta opcional. Uma missão é uma cópia privada e sua execução é gerenciada por Galeata. subagents O vendedor é uma delegação interna em sua sessão: sua exibição não demonstra múltiplas missões paralelas ou uma agregação completa de seus resultados. O piloto tem um resumo limitado e deve verificar os resultados disponíveis.

<a id="intégration-automatique"></a>

## Integração automática

Quando todo o trabalho solicitado é concluído e verificado, o piloto declara-o explicitamente com `mission.propose_integration`. Galeata parar de executar em repouso, verificar as impressões da cópia e do original, integrar todas as alterações e, em seguida, limpar a cópia. Nenhuma seleção de arquivos ou confirmação do aplicativo é necessária. Uma simples curva completa nunca ativa esta operação.

A consulta das diferenças continua a ser facultativa com **Rever as alterações**. Alterações de texto não duplicantes são fundidas em três versões. Para outros conflitos, o servidor mantém base, original e resulta em `.galeata-resolution` copiar e devolver `resolution_required` com uma `resolutionId`. O driver transmite estas versões para `mission.send`, pede-lhe uma resolução fundamentada e verifica, em seguida, lê `mission.results` e declara pronto trabalho com este ID e pegada atual (`fingerprint`). Um identificador desatualizado, uma marca de resultado antiga ou uma alteração concorrente ao original proíbe a aplicação desta resolução. Nenhuma fusão técnica é confiada ao usuário. O original é reverificado antes de cada escrita. As tentativas são limitadas a três afirmações; uma raça repetida requer uma investigação sem apagar os resultados. Os buffers não registrados impõem uma expectativa; seu backup desencadeia uma nova tentativa nativa na declaração já registrada. O periódico durável mantém as impressões e as versões básicas e de resultados. Uma nova declaração proprietária retoma automaticamente a integração interrompida, revalidando os originais, sem nova validação do usuário. As entradas já feitas são reconhecidas e não são repetidas. Se o original tiver mudado, Galeata arquivar o periódico, manter as versões e retornar por fusão ou resolução delegada em três versões. A conversão da recuperação é persistente e não altera nenhum arquivo original; pode ser repetida após a interrupção. O contador de três tentativas persistentes também se aplica às repetições. Um erro nunca justifica a exclusão dos resultados.

<a id="nettoyage-et-reprise"></a>

## Limpeza e recuperação

Após a aplicação completa, as cópias privadas são limpas e o recibo é mantido. Um abandono requer confirmação e destrói mudanças não implementadas. A exclusão da conversa para os seus intérpretes; as suas cópias não são apagadas automaticamente. Ao retomar a sessão da conversa, a missão é restaurada graças ao seu contexto persistente.

Uma integração interrompida mantém um log; o piloto pode renovar sua declaração para retomá-lo. Entretanto, um arquivo modificado provoca um conflito; Nenhuma recuperação força a sua queda. A integração incompleta não pode ser limpa pela interface.

<a id="limites"></a>

## Limites

- Linux, com Claude Code ou Codex instalado. Nenhum repository Git ou conta remota necessária; nenhuma branch ou metadados O Git é adicionado ao original.
- Os buffers não registrados bloqueiam a preparação inicial da cópia e protegem a integração; salve-os para permitir a recuperação.
- Não mais do que dois executantes ativos por projeto. As conversas piloto permanecem independentes.
- Cópia limitada a 50.000 entradas, 256 Mio e 2 Mio por arquivo. Links simbólicos e arquivos especiais são recusados. Os metadados do Git, dependências, caches e nomes de arquivos de ambiente ou chaves conhecidas estão excluídos. Este filtro não é uma detecção exaustiva de segredos.
- Consulta limitada aos primeiros 500 arquivos; Integração automática inclui todas as alterações. Previsão de texto limitada a 128 Kio; binário não tem pré- visualização de texto.
- Uma instrução delegada não deve conter mais de 32 Kio; uma missão não aceita mais de 256 identificadores instrucionais. O resumo devolvido ao piloto é limitado. Saídas detalhadas permanecem pesquisáveis na atividade de desempenho enquanto seu histórico estiver disponível.
- Cópias são preparadas fora da interface de thread, mas seu progresso detalhado e cancelamento permanecem para ser adicionado. Pastas vazias, submódulos e configurações dependentes do caminho não têm processamento especializado.
- Um espaço antigo criado pela interface experimental manual não é arbitrariamente atribuído a uma conversação e não é excluído automaticamente.
- Os agentes não podem permanecer em serviço após o encerramento de Galeata. O serviço permanente, as tarefas recorrentes e a execução remota continuam a ser desenvolvimentos planeados.


<a id="modèle-des-exécutants"></a>

## Modelo de intérpretes

O piloto mantém o seu modelo. Para uma tarefa simples, o executor utiliza um modelo econômico apenas se o catálogo do mesmo fornecedor identificar um explicitamente e sem ambiguidades. Caso contrário, ele mantém o modelo pai sem anunciar economias. O motorista pode escolher um modelo disponível ou o perfil pai na primeira remessa. As tarefas complexas usam o modelo pai; após uma dificuldade ou falha de auditoria relatada, uma transição requer justificação. Apenas uma transição é permitida por missão para evitar oscilações.

As mudanças ocorrem entre as rodadas, na mesma cópia privada, com sessão retomada quando o CLI Permite. O catálogo e a confirmação da alteração são esperados por um período limitado de tempo sem manter os agentes bloqueados. Nenhuma mudança não confirmada desencadeia o envio de trabalho. O modelo e a razão reais aparecem na entrada Subagente existente. Permissões e imagens seguem o caminho habitual. Nenhuma classificação pautal ou econômica por família é inventada; descrições e nomes nunca participam do ranking.


<a id="catalogue-économique-local-versionné"></a>

## Versão do catálogo económico local

O administrador do post pode criar `model-metadata.json` no diretório global de dados de Galeata (`$XDG_DATA_HOME/dev.olivierlb.galeata`, ou `~/.local/share/dev.olivierlb.galeata`). Para escolher outro arquivo local, defina `GALEATA_MODEL_METADATA_SOURCE=/chemin/catalogue.json` no ambiente de lançamento Galeata. Sem discussão MCP não permite alterar este caminho. Editar este arquivo não requer recompilação ou reiniciar; a variável ambiente requer uma recuperação. Nenhum serviço externo adicional ou download de preço está ativado.

O catálogo inicial `resources/model-metadata.json` é automaticamente inicializado na primeira decisão, sem configuração. Revisão de 2 de dezembro de 2026, válida 30 dias: GPT-6 Luna é preferida aos modelos Codex mais poderoso conhecido por uma tarefa simples; Claude Haiku 5.5 é preferido ao Sonnet 5.5 e Opus 5.5 quando o CLI indicar os seus identificadores exactos. Estas escolhas são uma política Galeata de uma delegação específica, baseada [Recomendações do OpenAI](https://developers.openai.com/api/docs/models), [Usos Codex](https://chatgpt.com/codex/pricing/) e [Apresentação oficial Haiku 5.5](https://www.anthropic.com/claude-haiku-5-5). Capacidades e hierarquias são decisões de política editorial; não afirmam medir uma taxa de assinatura ou garantir o sucesso de uma tarefa. Identificadores desconhecidos não recebem nenhuma classificação implícita.

A política está disponível independentemente do binário como arquivo JSON. Em Preferências → Agentes, o campo Source dos metadados do modelo permite que você escolha seu caminho absoluto; deixando vazio restaura o catálogo global. Um arquivo inválido é recusado. Esta configuração é reservada para a interface nativa. A fonte local é dada prioridade sobre a variável ambiente histórico. Para instalar uma revisão mantida separadamente no diretório global, inicie:

```sh
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json
# Vérifier aussi l’accessibilité des références officielles, avec délai 10 s et 2 Mio maximum :
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json --verify-sources
```

Sem `--catalog`, o comando instala os dados entregues em `resources/model-metadata.json`. `--output` permite- lhe apontar para um caminho escolhido nas preferências. O comando recusa uma revisão expirada ou futura e substitui o arquivo atomicamente; ele não renova artificialmente as datas. O mantenedor deve revisar fontes oficiais, modificar entradas de dados (identificadores, perfis e linhas), datar a revisão e distribuir o novo JSON. A verificação HTTP controla a acessibilidade das referências e não deduz nenhuma classificação de seu texto. Não é anunciada nenhuma descoberta autônoma de modelos futuros nem atualização silenciosa online. O usuário pode aplicar uma nova revisão com o mesmo comando, sem editar o JSON ou reconstruir Galeata.

Cada entrada pode conter `policy: {"billingScope":"codex-cli-policy","rank":0}`. Uma classificação inferior só é preferida se o pai tiver uma classificação dentro do mesmo perímetro e o mesmo fornecedor; linhas de perímetros diferentes nunca são comparadas. `basis: policy` e uma razão traduzida distingue esta escolha de uma comparação pautal APITaxas API estruturas estruturadas comparáveis continuam a ser prioritárias onde existem.

Cada entrada requer `provider` (identificador CLI, por exemplo `codex` ou `claude`), `modelId` exacta, `provenance` (referência verificável ou política local explícita), `asOf` e `expiresAt` (Unix segundos), e `capabilities` (lista de perfis certificados, `simple` e possivelmente `images`). `cost: null` representa um custo desconhecido. Um custo conhecido contém `billing` (`api` ou `subscription`), `currency`, `unit`, `input` e `output` (quantidades positivas ou zero nesta unidade). As taxas de assinatura nunca são comparadas às taxas API ou classificados entre eles. Para API, apenas são comparadas moedas e unidades idênticas ; um candidato deve custar tanto quanto a mãe em ambas as dimensões e dominar todos os candidatos comparáveis. Não se assume qualquer taxa de câmbio ou combinação de preços de entrada/saída. Perfis complexos e pais mantêm o modelo pai.

O catálogo CLI sempre tem autoridade para disponibilidade. Adicionar um novo ID disponível no JSON é suficiente sem alterar o código. As imagens também requerem capacidade `images` para a selecção económica. Os custos desconhecidos e as unidades incompatíveis não são classificados como tarifas; No entanto, uma política explícita pode orientar a delegação. As capacidades ausentes excluem o candidato. O período máximo de validade é de 31 dias; os arquivos são limitados a 256 Kio e 1.024 modelos, com rejeição de duplicatas e campos desconhecidos. A 'cache' `model-metadata-cache.json` é substituído por renomear após validação completa; uma fonte ausente ou inválida mantém o último cache válido. Está excluída uma entrada expirada. `sourceStatus` descreve a leitura da fonte; `status` descreve a aplicabilidade da decisão: `missing` se o fornecedor não dispuser de um modelo ou de uma base comparável, `stale` Se as entradas aplicáveis tiverem expirado ou tiverem sido futuras, e `fresh` apenas com um candidato atual. Um cache ilegível é reportado por `cacheStatus: invalid`. A versão e a origem são indicadas na decisão MCP e entrada Subagentes. Um cache válido pode ser usado offline; Caso contrário, a retirada dos pais aplica-se sem anunciar economias.

A decisão mantém-se em cada `requestId`Uma nova instrução repete a fonte; um reavivamento do mesmo pedido retorna sua decisão registrada apesar de uma atualização. A mudança de modelo permanece limitada a uma transição motivada entre torres. A leitura refere- se apenas a arquivos comuns locais; não é utilizado qualquer atraso na rede ou o ponto final do fornecedor. Os volumes são limitados, mas um sistema de arquivos remotos montado em vez do arquivo local pode bloquear suas próprias operações: use um arquivo no disco local.

A API modelos oficiais [Antrópico](https://platform.claude.com/docs/en/api/http/models) e [OpenAI](https://developers.openai.com/api/reference/resources/models) não fornecer um contrato de custo/capacidade comum para as assinaturas CLICatálogos CLI Políticas padronizadas atuais não carregam custos estruturados ou classificação de política documentada, então esta versão usa dados de política revisados sem inventar um adaptador tarifário nativo. Nenhum texto de marketing é analisado e nenhuma tarefa ou dados secretos são transmitidos.


Os pseudónimos só são reconciliados com um identificador completo se o CLI explicitamente fornece `resolvedModel` ; o candidato devolvido continua a ser o identificador selecionável do CLI. Não são aplicados prefixos, familiares ou nomes. Sem uma identidade nativa resoluta ou entrada exata, o modelo permanece desconhecido.
