[English](../en/crash-relay.md) · [Français](../fr/crash-relay.md) · [Español](../es/crash-relay.md) · [Português (Brasil)](crash-relay.md) · [Deutsch](../de/crash-relay.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="relais-de-plantages--signalement-sans-compte-github"></a>

# Relé de falhas: envio de relatórios sem conta para GitHub

Código: [`services/crash-relay/`](../../services/crash-relay/).

<a id="hébergement-retenu--cloudflare-workers-free"></a>

## Hospedagem escolhida: Cloudflare Workers Free

O relé preferido está agora em [`services/crash-relay/cloudflare/`](../../services/crash-relay/cloudflare/). Usa um subdomínio HTTPS gratuito `galeata-crashes.<compte>.workers.dev` Nenhum servidor ou domínio comprado é necessário. Manter a conta em **Workers Free** ; as cotas gratuitas do Worker e do Durable Object bloqueiam operações acima dos limites. Não assine um plano pago para este serviço.

O Worker usa o mesmo formato de validação e ticket que o relé Node. Um objeto durável com armazenamento **SQLite** armazena até 10.000 assinaturas por tempo indeterminado, inclusive após reinicializações, e limita o total de tentativas de salvamento a GitHub (issue criação e atualização de contadores) a **25 por dia UTC**, incluindo erros. Ao atingir o limite de armazenamento, novas assinaturas são rejeitadas com HTTP 429 sem apagar grupos existentes. Solicitações adicionais recebem HTTP 429 e ficam no dispositivo para uma nova tentativa posterior. Assinaturas já enviadas recebem HTTP 204 sem um novo issue. O armazenamento contém apenas assinaturas, números de issues, IDs aleatórios de relatórios, estados e contadores; relatórios completos são enviados diretamente para GitHub.

Um limite de cinco solicitações por minuto e por IP no Cloudflare protege o endpoint (contador aproximado por ponto de presença). O código do relé não inclui endereços IP nos relatórios nem os armazena. O corpo da solicitação é limitado a 32 KiB. A observabilidade do aplicativo Worker está desativada. Exceder uma cota nunca gera uma falsa confirmação de entrega.

<a id="ce-qui-remonte-rapports-schéma-3"></a>

### O que é relatado (esquema 3)

- **Panic do Rust** : categoria, arquivo e linha em Galeata, com uma pilha de chamadas limitada aos símbolos em Galeata.
- **Sinal fatal** (`SIGSEGV`, `SIGABRT`, `SIGBUS`, `SIGILL`, `SIGFPE`, `SIGQUIT`): registrado por um manipulador de sinais seguro, após o qual o comportamento original é retomado.
- **Falha de exibição do WebKit** : o processo web é encerrado enquanto a janela permanece aberta (página em branco). O relatório é enviado imediatamente, sem aguardar reinicialização.
- **Erro nativo GTK/GLib** : na reinicialização, o log do sistema referente ao processo encerrado é lido novamente (`journalctl --user _PID=…`, limitado a 200 linhas e 3 s). Apenas os identificadores são mantidos: domínio (`Gtk`), nível, arquivo C e linha, função, nomes de bibliotecas (`libpixbufloader-svg.so`) e índices (`missing_library`, `gtk_assertion`, `x_io_error`…). Sem mensagens brutas nem caminhos.
- Um encerramento solicitado (`SIGTERM`, `SIGHUP`, `SIGINT` : logout, `kill`, Ctrl+C) é **não** uma falha: é registrado localmente (`local-*.json`) e nunca transmitido.

Relatórios do esquema 2 continuam sendo aceitos, com as mesmas assinaturas de agrupamento.

<a id="vérifications-locales-sans-compte-cloudflare"></a>

### Verificações locais sem conta Cloudflare

```sh
npm ci --prefix services/crash-relay/cloudflare
npm test --prefix services/crash-relay/cloudflare
```

O teste compila com uma versão fixa do Wrangler e depois usa o ambiente `workerd` real por meio do Miniflare. A API GitHub é simulada: validação, rejeição de corpo excessivo, falha e nova tentativa, deduplicação após reinicializações, concorrência, limites de taxa por cliente e cotas diárias. Nenhum issue real é criado.

<a id="activation-dans-ton-compte"></a>

### Ative na sua conta

1. Criar ou usar uma conta **Cloudflare Workers Free** e escolher o seu subdomínio `workers.dev`.
2. Permitir a implantação por um token do Cloudflare limitado a Workers e Durable Objects na sua conta. Mantenha o token na chaveiro do sistema e passe-o temporariamente ao Wrangler por meio de `CLOUDFLARE_API_TOKEN`, com `CLOUDFLARE_ACCOUNT_ID`. Não crie um arquivo contendo o token localmente, `.env` ou `.dev.vars` em texto simples. Nenhum token é exigido para os controles locais acima mencionados.
3. Lançar `npm run deploy --prefix services/crash-relay/cloudflare`. A configuração só cria o Trabalhador, seu limitador e o Objeto Durável SQLite disponível no plano gratuito.
4. No painel Cloudflare, adicione a variável **secreto** `GITHUB_TOKEN` (criptografado), com permissão de salvamento de Issues em `OlivierLB/Galeata` apenas. `GITHUB_REPOSITORY` já está configurado sem segredo. Até que token seja adicionado, o relé retorna HTTP 503.
5. Verificar `/health` (presente configuração), então `/ready` : leitura autenticada de GitHub sem criar uma issue, mantida em cache por 15 minutos no Durable Object. Um token revogado ou que expira em menos de 14 dias retorna HTTP 503. Essa leitura não comprova a permissão de salvamento de Issues; verifique-a uma vez criando explicitamente uma issue. Se GitHub não fornecer um cabeçalho de expiração, defina `GITHUB_TOKEN_EXPIRES_AT` (Data ISO) em variáveis Cloudflare. Sem uma data disponível, apenas a validade atual é verificada.
6. Salvar endereço `https://galeata-crashes.<compte>.workers.dev/crashes` em segredo GitHub `GALEATA_CRASH_ENDPOINT` (libertações) e **variável** Ações com o mesmo nome: `scripts/install-local.sh` lê usando `gh` para builds locais, sem gravá-lo no código-fonte. Ainda pode ser substituído pela variável de ambiente do build. O cliente usa um User-Agent explícito Galeata para clientes automatizados em `workers.dev`.

Um build local por si só não implanta o relé. A implantação exige sua conta e o GitHub segredo no Cloudflare. Uma GitHub resposta perdida após a issue criação pode excepcionalmente causar duplicação em uma nova tentativa; o protocolo de criação de uma issue não é estritamente idempotente.

Referências: [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/), [SQLite Durable Objects no plano gratuito](https://developers.cloudflare.com/durable-objects/platform/pricing/), [endereço workers.dev e User-Agent](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).

<a id="exploitation-automatisée-sans-abonnement-supplémentaire"></a>

## Operação automatizada sem assinatura adicional

A repositório é público e utiliza runners Linux padrão do GitHub Actions e a conta Cloudflare existente em **Workers Free** . Não ative Workers Paid, runners pagos ou qualquer produto pago. Os limites do plano gratuito continuam aplicáveis.

In GitHub → Configurações → Segredos e variáveis → Ações, configure :

- `GALEATA_CRASH_ENDPOINT` : Endereço HTTPS terminando com `/crashes`, passado aos builds de lançamento (substitui o endereço padrão). Publicar uma tag falha se estiver ausente.
- `CLOUDFLARE_ACCOUNT_ID` : ID da única conta de implantação.
- `CLOUDFLARE_API_TOKEN` : token dedicado a esta conta, com permissões Workers Scripts Edit e Account Settings Read. Restrinja-o a esta conta e defina uma data de expiração. Não reutilize uma chave global nem compartilhe o token numa conversa.

Esses valores não são armazenados em arquivos versionados. O endereço do relé é necessariamente visível no binário distribuído. `GITHUB_TOKEN` permanece exclusivamente nos segredos do Worker; o fluxo de implantação não o substitui.

O workflow `Crash relay` testa PRs sem segredos e depois implanta alterações no relé em `main` somente após a aprovação dos testes. Uma execução manual a partir de `main` permite reimplantar. A verificação diária chama `/ready` e falha se o relé estiver indisponível, se o token for inválido ou estiver próximo da expiração. Ative notificações pessoais de falha do GitHub Actions: GitHub → Settings → Notifications → Actions. Execuções agendadas dependem do GitHub ; podem sofrer atraso ou ser desativadas após longos períodos de inatividade no repositório Público.

Ocorrências atualizam a mesma issue mesmo que esteja fechada, sem reabri-la automaticamente. Um alarme agrupa as atualizações dos contadores a cada hora e tenta novamente após falha ou estouro de cota. Preserva o texto da issue e substitui apenas o bloco do contador. Relatórios do esquema 2 são deduplicados por ID durante 30 dias (até 100.000 IDs). Relatórios antigos sem ID podem contabilizar novas tentativas. Portanto, o contador representa relatórios recebidos, não um número garantido de falhas distintas. Nenhum relatório completo é armazenado no Durable Object.

Durante a migração, assinaturas antigas sem um issue número continuam deduplicadas pelo período de validade de uma hora; o issue associado não é importado automaticamente. Uma GitHub resposta perdida após a criação ainda pode excepcionalmente causar duplicação.

Referências: [implantação GitHub Ações](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/), [Quotas de trabalhadores](https://developers.cloudflare.com/workers/platform/limits/), [Notificações Ações](https://docs.github.com/en/account-and-profile/managing-subscriptions-and-notifications-on-github/setting-up-notifications/configuring-notifications).

<a id="rapports-et-détection"></a>

## Relatórios e detecção

O aplicativo deixa um marcador para cada processo e o remove ao sair normalmente. Na próxima inicialização, marcadores de processos que não existem mais são examinados. Encerramentos solicitados e identificados pelo sinal permanecem locais; todos os demais se tornam relatórios pendentes. Várias janelas ativas não são consideradas falhas. Um processo que desaparece sem sinal recuperável é classificado como saída anormal, sem alegar conhecer a causa.

O relatório ampliado (esquemas 2 e 3) contém:

- Um ID aleatório por relatório, a versão e o commit usado no build.
- Linux, arquitetura, versão numérica do kernel e tipo de exibição (Wayland/X11/desconhecido).
- Horários de inicialização e do último snapshot, duração da sessão e memória RSS em KiB.
- Os últimos 32 eventos técnicos: nome da operação permitida, horário, duração, resultado e código de erro genérico.
- Para um panic do Rust: categoria (assertion, unwrap, index, overflow ou outra), arquivo-fonte **ligado Galeata** relativo ao repositório, linha, coluna e no máximo 32 símbolos de chamada de Galeata.

Mensagens brutas de panic, caminhos absolutos, nomes de usuário, nomes de máquinas, argumentos de comandos, conteúdo de arquivos e conversas são excluídos. O token para distinguir PIDs reutilizados permanece apenas no marcador local e é removido do relatório enviado.

Um snapshot atômico é salvo a cada 15 segundos e a cada erro técnico. Um panic dispara uma captura imediata. A pilha de chamadas depende dos símbolos disponíveis no binário e pode estar vazia em um build otimizado. O esquema 3 adiciona ao snapshot o sinal fatal ou os identificadores nativos disponíveis. Com SIGKILL ou interrupção sem diagnóstico recuperável, só o último snapshot disponível pode ser recuperado; o relatório não afirma conhecer a causa exata. Um panic capturado pelo aplicativo também é mantido após uma saída normal.

Envios com falha permanecem pendentes até a próxima inicialização (no máximo 16 relatórios de 32 KiB cada). A validação do relé reconstrói um objeto com campos permitidos e rejeita campos técnicos arbitrários. Relatórios mínimos antigos continuam sendo aceitos.

Apenas uma resposta HTTP 204 do relé permite ao cliente excluir um relatório pendente. Os diagnósticos locais distinguem `crash.report_sent`, `crash.report_rejected` (HTTP 400 ou 413), `crash.report_deferred` (HTTP 429 ou 5xx) e `crash.report_failed` (transporte ou resposta inesperada), sem registrar o endereço ou o corpo da resposta. Os testes comparam as operações nativas permitidas com o validador do relé e enviam um relatório representativo do WebKit ao ambiente real do Worker com GitHub simulado. A `/ready` verificação confirma acesso a GitHub ; por si só, não verifica a compatibilidade com relatórios emitidos pelo aplicativo.

Implante [`services/crash-relay/server.mjs`](../../services/crash-relay/server.mjs) com Node 24 atrás de um proxy HTTPS que limite a taxa e o tamanho das solicitações. Forneça `GITHUB_TOKEN_FILE` por meio do armazenamento de segredos do servidor e `GITHUB_REPOSITORY=OlivierLB/Galeata`. Os token deve ter permissão de salvamento de Issues somente para este repositório. Nunca é incluído no aplicativo distribuído. O relé agrupa relatórios com a mesma versão, build e assinatura de panic (origem, linha e pilha de chamadas) por uma hora. Duas causas diferentes na mesma versão portanto criam duas issues. A deduplicação é feita em memória e reiniciada se o relé for reiniciado.

O relé padrão só ouve `127.0.0.1:8787`. `GET /health` retorna 204 se sua configuração estiver presente (isso não verifica os direitos de token ligado GitHub). Os usuários não precisam de conta. Os testes não enviam relatórios reais: a API GitHub é simulada.

<a id="déploiement-préparé"></a>

## Modelos de implantação

Arquivos [`galeata-crash-relay.service`](../../services/crash-relay/galeata-crash-relay.service) e [`nginx.conf.example`](../../services/crash-relay/nginx.conf.example) ligado `services/crash-relay/` fornecem um ponto de partida para um servidor Linux com Node 24, nginx e systemd, com suporte a `LoadCredentialEncrypted` e `%d` (sistema 252 ou posterior).

1. Copiar `services/crash-relay/server.mjs` e `services/crash-relay/core.mjs` abaixo `/opt/galeata-crash-relay/`, acessível para leitura pelo serviço.
2. Criar um segredo encriptado `/etc/credstore.encrypted/galeata-github-token` com `systemd-creds encrypt --name=github-token - /etc/credstore.encrypted/galeata-github-token`, token na entrada padrão do armazenamento de segredos do servidor. Não coloque no histórico do shell nem no repositório.
3. Instale a unidade systemd e então execute `systemctl daemon-reload` e `systemctl enable --now galeata-crash-relay`.
4. Adapte o domínio e os certificados HTTPS no modelo nginx e depois verifique `nginx -t` antes de recarregar. O modelo limita a taxa de solicitações e o tamanho dos relatórios; acessos HTTP não são registrados.
5. Verificar `curl --fail http://127.0.0.1:8787/health`, depois configure o endpoint público do build abaixo. A criação do primeiro teste real de issue deve ser uma verificação explícita no repositório Escolhido.

Esses modelos não são executados automaticamente na máquina de desenvolvimento. Você deve fornecer hospedagem, um domínio e um armazenamento de segredos do servidor para ativar o serviço.

Compilar a aplicação com `GALEATA_CRASH_ENDPOINT=https://votre-service/crashes` definida no ambiente de build do Rust. Passe também a variável ao contêiner se usar Docker. Sem essa configuração, os relatórios ficam locais; nenhum envio é indicado como bem-sucedido. O relé é fornecido, mas não implantado por esta alteração.

Contrato GitHub : https://docs.github.com/en/rest/issues/issues#create-an-issue

Referências de implantação: [credenciais systemd](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#Credentials), [limitação de taxa do nginx](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html).
