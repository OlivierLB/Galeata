[English](../en/privacy.md) · [Français](../fr/privacy.md) · [Español](../es/privacy.md) · [Português (Brasil)](privacy.md) · [Deutsch](../de/privacy.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="politique-de-confidentialité"></a>

# Política de Privacidade

Esta página descreve os tratamentos encontrados no Galeata 01.0 a 1 de Dezembro de 2026. Galeata é uma aplicação Linux local mantida na repository [OlivierLB/Galeata](https://github.com/OlivierLB/Galeata)Ela não está a pedir uma conta. GaleataSuas funções podem iniciar programas e contatar os serviços descritos abaixo.

<a id="données-conservées-sur-votre-machine"></a>

## Dados armazenados na sua máquina

Planos, eventos de atividade, handoffs, preferências e resultados de controle são mantidos em SQLite, no diretório de aplicativos Tauri: normalmente `$XDG_DATA_HOME/dev.olivierlb.galeata`, ou `~/.local/share/dev.olivierlb.galeata`. Metadados podem conter caminhos de projeto e textos que você ou seus agentes relataram. Eles não estão sincronizados para uma conta Galeata.

Os elementos antigos das conversas também estão arquivados neste banco de dados para limitar a RAM. Este cache pode conter mensagens, imagens, entrada e saída de ferramentas, diferenças e decisões. É isolado por projeto e conversa. Fecha explicitamente uma conversa remove seu cache após os escritos atuais; caches deixadas por uma parada de aplicativo permanecem retidos sem expiração automática. Eles não são expostos pelas ferramentas MCP e transmitida em diagnósticos.

Painel de recursos lê nomes curtos, identificadores, medidores de CPU, memória residente e medidores de GPU disponíveis a partir de processos Galeata e seus descendentes no Linux. Ele não lê os argumentos deles. As medições e gráficos permanecem na memória, com no máximo 30 amostras, e não são enviados para um departamento externo. O modo de renderização escolhido é salvo no diretório da aplicação.

O editor lê e escreve arquivos em projetos que você abre. Sessões Codex e Claude Code são lidos de seus diretórios locais para permitir sua descoberta e recuperação; seus arquivos e preservação permanecem gerenciados por essas ferramentas. A ferramenta de linguagem selecionada pelo usuário e as configurações do servidor também podem ser lidas ou modificadas localmente.

A tokens conexões GitHub e GitLab embutido no cofre do Serviço Secreto Linux, sob o serviço `dev.olivierlb.galeata`, com uma entrada associada ao projeto. Não estão registados em SQLite. A função desconectar apaga esta entrada. Git usa seus mecanismos de autenticação Git existentes separadamente.

A [Missões](missions.md) também reter uma cópia privada, instruções, resumos e metadados de recaptura. Registros de integração e resolução podem manter as versões necessárias para recuperação. Após a integração completa, a cópia é limpa e um recibo permanece retido; fechar uma conversa não apaga automaticamente sua cópia. O filtro de arquivo sensível da cópia não detecta todos os segredos.

<a id="services-que-vous-utilisez-depuis-galeata"></a>

## Serviços que utiliza desde então Galeata

| Função | Dados susceptíveis de deixar a máquina | Destinatário |
| --- | --- | --- |
| Codex ou Claude Code | Mensagens, referências a arquivos, contexto e operações transmitidas pelo CLI de acordo com a sua configuração e autorizações | Fornecedor e ferramentas configuradas neste CLI |
| Ligação GitHub ou GitLab | TokenAPI, identificação de repository e pedidos de consulta | Origem HTTPS configurada para esta conexão |
| Busca, pull ou push Git | Referências e objetos Git necessário para operação | Remotos configurados no seu repository |
| Terminal, controles, servidores de linguagem e outros programas lançados | Dados a que estes programas têm acesso, consoante o seu funcionamento | Serviços utilizados por estes programas |
| Relatórios de plantação, se um relé estiver integrado na compilação | Relatório técnico filtrado descrito abaixo | Relés de plantação e GitHub |

As políticas de provedor se aplicam aos seus serviços. A contenção de MCP interna não é uma caixa de areia para programas, CLI ou outros servidores MCP Estás a lançar.

<a id="mcp-interne"></a>

## MCP Interno

A Ponte `galeata-mcp` usa o stdin/stdout e depois um soquete Unix local. Não expõe um serviço HTTP público. Ferramentas podem ler instruções, resultados de pesquisa e diferenças de projeto, ou registrar declarações do plano e agentes. Suas respostas tornam-se acessíveis ao cliente MCP e seu fornecedor de acordo com a configuração deste cliente. O servidor não consulta o tronco de tokens através destas ferramentas. A edição do compartilhamento de contexto, desabilitado por padrão e habilitado para projetos em preferências, também pode transmitir seleção e buffers não registrados para o cliente MCP. Estes instantâneos são armazenados na memória, expiram após 30 segundos e são excluídos quando desativados. Permissão separada permite consultas semânticas: servidores de linguagem configurados podem ser iniciados e receber conteúdo em disco ou buffers compartilhados completos. Os seus próprios tratamentos e acesso à rede permanecem aplicáveis.

O diretório da aplicação está em modo `0700` e o soquete de moda `0600`. Essas permissões protegem o acesso entre usuários do Linux; eles não bloqueiam outro processo executado sob sua própria conta. Ver [contrato MCP](mcp.md).

<a id="diagnostics-locaux-et-rapports-de-plantage"></a>

## Diagnósticos locais e relatórios de acidentes

Revistas técnicas locais contêm nomes de transações, datas, durações, resultados e códigos de erro genéricos autorizados. Argumentos brutos, conteúdo de arquivo e mensagens de erro não são copiados para estes logs. Cada jornal é limitado a cerca de 512 Kio e a limpeza inicial mantém até oito jornais anteriores.

Os instantâneos de falhas contêm um identificador aleatório em relação à versão e ao commit Compilação, Linux e sua arquitetura, a versão digital do kernel, o tipo de exibição, datas, duração da sessão, memória usada e no máximo 32 eventos técnicos. Dependendo da desagregação, podem incluir uma categoria de pânico, caminhos de origem relacionados com o repository Galeata, linhas e símbolos Galeataa fatal sinal ou identificadores de biblioteca nativa. Recuperação pode ler uma parte limitada do log do sistema de processo; apenas os identificadores técnicos selecionados estão incluídos no relatório.

Conversas, conteúdo dos projetos, tokens, argumentos de comando, nomes de usuários, nomes de máquinas, caminhos absolutos e mensagens de pânico bruto são excluídos desses relatórios. Os dados recebidos pelo relé são novamente validados e filtrados. Os detalhes do diagrama e seus limites são descritos no [guia de relé](crash-relay.md).

**O envio é automático quando um endereço de relé HTTPS foi integrado ao binário na compilação.** Relatórios pendentes são revisados no próximo lançamento; falhas do WebKit podem ser transmitidas imediatamente. A versão atual não oferece uma preferência para desativar este envio. Uma compilação sem `GALEATA_CRASH_ENDPOINT` Mantém os relatórios locais. Os acórdãos solicitados identificados como tal continuam a ser locais.

O relé Cloudflare recebe necessariamente o endereço IP da conexão para processar e limitar consultas. O código de aplicação do relé não o adiciona aos relatórios e não o armazena no seu armazenamento; Isso não descreve o processamento específico da infraestrutura Cloudflare. O relatório técnico é utilizado para criar ou actualizar **issue Público** na repository GitHub do projeto. A token GitHub usado para isso permanece no lado relé, nunca na aplicação distribuída.

<a id="conservation-et-suppression"></a>

## Retenção e eliminação

Planos, preferências e eventos SQLite não tem tempo de validade automático. As reservas de arquivos cooperativos adicionam identificadores de localização e sessão SQLite, com expiração de 30 a 3.600 segundos; linhas expiradas são limpas durante as mutações seguintes. As reservas activas são visíveis para outros agentes do mesmo projeto para evitar colisões. Fechar Galeata e salvar o que você deseja manter antes de excluir seu diretório de aplicativos. Esta remoção não remove arquivos de seus projetos, ou sessões de CLI, nem as entradas do system keyring : Desligue os serviços antes de excluir dados locais.

A recuperação limita as engrenagens pendentes a 16 engrenagens de até 32 Kio e mantém até oito engrenagens de parada solicitadas. Um relatório bem- sucedido é removido da linha local. O relé Cloudflare não mantém relatórios completos em seu Objeto Durável; mantém as assinaturas e números de questões sem expiração automática, até um limite de 10.000 assinaturas, identificadores de deduplicação e medidores. Os identificadores do relatório do diagrama 2 são desduplicados durante 30 dias. Os detalhes e o comportamento do antigo relé Node diferem: ver [guia de relé](crash-relay.md).

A issues GitHub não são apagados automaticamente. Para solicitar a remoção de um relatório publicado, contacte o mantenedor do [repository Galeata](https://github.com/OlivierLB/Galeata), indicando o número do assunto ou identificando o relatório e sem acrescentar dados sensíveis. A retirada de issue não garante cópias já feitas por terceiros. Os arquivos de sessão e os dados de serviço externo devem ser geridos com estas ferramentas ou fornecedores.

<a id="contact-et-modifications"></a>

## Contacto e alterações

Para uma pergunta sobre estes tratamentos, use os meios de contato [repository Projeto](https://github.com/OlivierLB/Galeata). Para uma vulnerabilidade ou uma fuga secreta, use o [alerta de segurança privado](https://github.com/OlivierLB/Galeata/security/advisories/new), sem publicação em issue Público.

Esta página é versionada com o código. A alteração dos fluxos de dados deve ser acompanhada de uma actualização desta descrição.
