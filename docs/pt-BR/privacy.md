[English](../en/privacy.md) · [Français](../fr/privacy.md) · [Español](../es/privacy.md) · [Português (Brasil)](privacy.md) · [Deutsch](../de/privacy.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="politique-de-confidentialité"></a>

# Política de Privacidade

Esta página descreve o tratamento de dados implementado no código do Galeata 0.1.0 em 1º de dezembro de 2026. Galeata é um aplicativo local para Linux mantido no repositório [OlivierLB/Galeata](https://github.com/OlivierLB/Galeata). Não é necessária uma conta do Galeata. Seus recursos podem iniciar programas e acessar os serviços descritos abaixo.

<a id="données-conservées-sur-votre-machine"></a>

## Dados armazenados na sua máquina

Planos, eventos de atividade, transferências, preferências e resultados de verificações são armazenados em SQLite, no diretório de aplicativos Tauri: normalmente `$XDG_DATA_HOME/dev.olivierlb.galeata`, ou `~/.local/share/dev.olivierlb.galeata`. Os metadados podem conter caminhos de projetos e textos declarados por você ou seus agentes. Não são sincronizados com uma conta do Galeata.

O conteúdo antigo de conversas também é arquivado nesse banco de dados para limitar o uso de RAM. Esse cache pode conter mensagens, imagens, entradas e saídas de ferramentas, diffs e decisões. É isolado por projeto e conversa. Fechar uma conversa explicitamente exclui seu cache após concluir gravações pendentes. Caches deixados ao encerrar o aplicativo permanecem armazenados sem expiração automática. Não são expostos por ferramentas internas MCP nem incluídos em diagnósticos.

O painel Recursos lê nomes curtos, IDs, contadores de CPU, memória residente e contadores de GPU disponíveis dos Galeata processos e seus descendentes no Linux. Não lê seus argumentos de linha de comando. As medições e o gráfico permanecem em memória, com no máximo 30 amostras, e não são enviados a serviços externos. O modo de renderização selecionado é salvo no diretório de dados do aplicativo.

O editor lê e grava arquivos nos projetos que você abre. Codex e Claude Code sessões são lidas de seus diretórios locais para permitir descoberta e retomada; essas ferramentas continuam gerenciando seus próprios arquivos e retenção. Configurações de ferramentas e servidores de linguagem escolhidos pelo usuário também podem ser lidas ou alteradas localmente.

A tokens para conexões integradas ao GitHub e GitLab são armazenados no chaveiro Linux Secret Service, sob o serviço `dev.olivierlb.galeata`, com uma entrada vinculada ao projeto. Não são armazenados em SQLite. Desconectar exclui essa entrada. O Git usa separadamente seus mecanismos de autenticação existentes.

A [missões](missions.md) também mantêm uma cópia privada, instruções, resumos e metadados de retomada. Os logs de integração e resolução de conflitos podem reter as versões necessárias à recuperação. Após a integração completa, a cópia é removida e um comprovante é mantido. Fechar uma conversa não exclui automaticamente sua cópia. O filtro de arquivos sensíveis da cópia não detecta todos os segredos.

<a id="services-que-vous-utilisez-depuis-galeata"></a>

## Serviços usados por meio de Galeata

| Função | Dados que podem sair da sua máquina | Destinatário |
| --- | --- | --- |
| Codex ou Claude Code | Mensagens, referências a arquivos, contexto e operações transmitidas pelo CLI de acordo com a sua configuração e autorizações | Provedor e ferramentas configurados nesta CLI |
| Conexão GitHub ou GitLab | Token para a API, ID do repositório e solicitações de leitura | Origem HTTPS configurada para esta conexão |
| Busca, pull ou push Git | Referências e objetos Git necessários à operação | Remotos configurados no seu repositório |
| Terminal, verificações, servidores de linguagem e outros programas iniciados | Dados acessados por esses programas conforme seu funcionamento | Serviços utilizados por esses programas |
| Relatórios de falhas, se houver relé integrado | Relatório técnico filtrado descrito abaixo | Relé de falhas e GitHub |

As políticas dos provedores se aplicam a seus serviços. Restrições no servidor interno MCP não isolam os programas, CLI ou outros servidores MCP que você inicia.

<a id="mcp-interne"></a>

## MCP Interno

A ponte `galeata-mcp` usa stdin/stdout seguidos de um socket Unix local. Não expõe serviço HTTP público. As ferramentas podem ler instruções do projeto, resultados de pesquisa e diffs, ou registrar declarações de planos e agentes. As respostas ficam disponíveis para o cliente MCP e seu provedor, conforme a configuração desse cliente. O servidor não acessa o chaveiro tokens chaveiro por meio dessas ferramentas. O compartilhamento de contexto do editor, desativado por padrão e ativado por projeto nas Preferências, também pode enviar seleções e buffers não salvos ao MCP cliente. Snapshots são mantidos em memória, expiram após 30 segundos e são apagados ao desativar o compartilhamento. Uma permissão separada habilita solicitações semânticas: os servidores de linguagem configurados podem ser iniciados e receber conteúdo do disco ou buffers compartilhados completos. Seu próprio tratamento de dados e acesso à rede continuam aplicáveis.

O diretório da aplicação está em modo `0700` e o socket no modo `0600`. Essas permissões protegem o acesso entre usuários Linux; não bloqueiam outro processo executado na sua própria conta. Consulte a [contrato MCP](mcp.md).

<a id="diagnostics-locaux-et-rapports-de-plantage"></a>

## Diagnósticos locais e relatórios de falhas

Logs técnicos locais contêm nomes de operações permitidas, horários, durações, resultados e códigos de erro genéricos. Argumentos, conteúdo de arquivos e mensagens brutas de erro não são copiados para esses logs. Cada log é limitado a cerca de 512 KiB, e a limpeza na inicialização mantém no máximo oito logs anteriores.

Snapshots de falhas contêm um ID aleatório por relatório, a versão e o commit usado no build, Linux e sua arquitetura, versão numérica do kernel, tipo de exibição, horários, duração da sessão, uso de memória e até 32 eventos técnicos. Dependendo da falha, podem incluir uma categoria de panic, caminhos de origem relativos ao repositório Galeata, linhas e símbolos de Galeata, um sinal fatal ou identificadores de bibliotecas nativas. A recuperação pode ler uma parte limitada do log do sistema referente ao processo; apenas os identificadores técnicos selecionados são incluídos no relatório.

Conversas, conteúdo de projetos, tokens, argumentos de comandos, nomes de usuário, nomes de máquinas, caminhos absolutos e mensagens brutas de panic são excluídos desses relatórios. Os dados recebidos pelo relé são validados e filtrados novamente. O esquema e seus limites são descritos no [guia do serviço de retransmissão](crash-relay.md).

**Os relatórios são enviados automaticamente quando um endereço HTTPS de relé está incorporado ao binário.** Relatórios pendentes são reenviados na próxima inicialização; falhas do WebKit podem ser enviadas imediatamente. A versão atual não tem opção para desativar o envio. Um build sem `GALEATA_CRASH_ENDPOINT` mantém os relatórios localmente. Encerramentos identificados como solicitados permanecem locais.

O relé Cloudflare necessariamente recebe o endereço IP da conexão para processar e limitar a taxa das solicitações. O código do aplicativo do relé não o adiciona aos relatórios nem o mantém no armazenamento; isso não descreve o tratamento de dados pela própria infraestrutura do Cloudflare. O relatório técnico é usado para criar ou atualizar uma **issue que é pública** no repositório do projeto no GitHub. O token do GitHub usado para isso permanece no serviço de retransmissão e nunca no aplicativo distribuído.

<a id="conservation-et-suppression"></a>

## Retenção e exclusão

Planos, preferências e eventos SQLite não têm expiração automática. Reservas cooperativas de arquivos adicionam caminhos e IDs de sessão a SQLite, com expiração de 30 a 3.600 segundos; linhas expiradas são limpas em gravações posteriores. Reservas ativas são visíveis a outros agentes do mesmo projeto para evitar colisões. Feche Galeata e faça backup de tudo que deseja manter antes de excluir seu diretório de dados. Isso não remove arquivos de projetos, sessões pertencentes ao CLI, nem as entradas do chaveiro do sistema : desconecte os serviços antes de excluir dados locais.

A recuperação limita os relatórios pendentes a 16 de até 32 KiB cada e mantém até oito relatórios de encerramento solicitado. Um relatório enviado com sucesso é removido da fila local. O relé Cloudflare não armazena relatórios completos no Durable Object; mantém assinaturas e números de issues sem expiração automática, até 10.000 assinaturas, junto com IDs de deduplicação e contadores. IDs de relatórios do esquema 2 são deduplicados por 30 dias. O relé Node anterior tem detalhes e comportamento diferentes; consulte o [guia do serviço de retransmissão](crash-relay.md).

A issues GitHub não são excluídos automaticamente. Para solicitar a remoção de um relatório publicado, contate o mantenedor por meio do [repositório Galeata](https://github.com/OlivierLB/Galeata), informando o número da issue ou o ID do relatório sem adicionar dados sensíveis. Remover uma issue não garante a remoção de cópias já feitas por terceiros. Arquivos de sessão e dados de serviços externos devem ser gerenciados por essas ferramentas ou provedores.

<a id="contact-et-modifications"></a>

## Contato e alterações

Para perguntas sobre esse tratamento de dados, use os canais de contato no [repositório do projeto](https://github.com/OlivierLB/Galeata). Para uma vulnerabilidade ou vazamento de segredo, use o [canal privado de comunicação de segurança](https://github.com/OlivierLB/Galeata/security/advisories/new)em vez de publicar em uma issue pública.

Esta página é versionada com o código. Alterações nos fluxos de dados devem ser acompanhadas de uma atualização desta descrição.
