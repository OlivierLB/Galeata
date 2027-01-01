[English](../en/crash-relay.md) · [Français](../fr/crash-relay.md) · [Español](../es/crash-relay.md) · [Português (Brasil)](crash-relay.md) · [Deutsch](../de/crash-relay.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="relais-de-plantages--signalement-sans-compte-github"></a>

# Relés de falhas: relatório sem conta GitHub

Código: [`services/crash-relay/`](../../services/crash-relay/).

<a id="hébergement-retenu--cloudflare-workers-free"></a>

## Alojamento: Cloudflare Workers Free

O relé preferido está agora em [`services/crash-relay/cloudflare/`](../../services/crash-relay/cloudflare/). Usa um subdomínio HTTPS gratuito `galeata-crashes.<compte>.workers.dev` Nenhum servidor ou domínio comprado é necessário. Manter a conta em **Workers Free** As cotas livres de trabalhadores e objetos sustentáveis bloqueiam operações além dos limites. Não subscrever um plano pago para este serviço.

O Worker usa o mesmo formato de validação e ticket que o relé Node. Um objeto durável com armazenamento **SQLite** detém até 10.000 assinaturas sem expirar, mesmo após reiniciar, e limita as tentativas de salvamento GitHub (criações e contadores) para **25 por dia UTC**, incluindo erros. Um limite de armazenamento alcançado recusa novas assinaturas com 429, sem excluir grupos existentes. Pedidos adicionais recebem 429 e permanecem no posto para um futuro envio. As assinaturas já transmitidas recebem 204 sem novos tickets. O armazenamento contém apenas assinaturas, números de questões, identificadores aleatórios de relatórios, declarações e medidores; relatórios completos são enviados diretamente para GitHub.

Uma limitação da nuvem de cinco consultas por minuto e IP protege a entrada (metro aproximado por ponto de presença). O IP não é adicionado ao relatório ou armazenado pelo código relé. Os corpos estão limitados a 32 Kio. A aplicabilidade do trabalhador está desactivada. Uma quota alcançada nunca produz uma falsa confirmação de expedição.

<a id="ce-qui-remonte-rapports-schéma-3"></a>

### O que sobe (Relatórios de calendário 3)

- **Rust de pânico** Categoria, arquivo e linha Galeata, bateria limitada a símbolos Galeata.
- **Sinal fatal** (`SIGSEGV`, `SIGABRT`, `SIGBUS`, `SIGILL`, `SIGFPE`, `SIGQUIT`) : gravado por um gestor de sinal seguro, em seguida, o comportamento original retoma.
- **Tela do WebKit** : o processo web morre enquanto a janela sobrevive (página branca). O relatório parte imediatamente, sem esperar pelo reavivamento.
- **Erro nativo do GTK/GLib** : no reavivamento, o periódico do sistema do processo morto é releado (`journalctl --user _PID=…`, limitado a 200 linhas e 3 s). Apenas os identificadores são mantidos: domínio (`Gtk`), nível, arquivo C e linha, função, nomes de bibliotecas (`libpixbufloader-svg.so`) e índices (`missing_library`, `gtk_assertion`, `x_io_error`...). Nenhuma mensagem ou caminho.
- Pedido de decisão (`SIGTERM`, `SIGHUP`, `SIGINT` : desconexão, `kill`Ctrl+C) **não** uma falha: é observada localmente (`local-*.json`) e nunca transmitido.

Os relatórios do esquema 2 continuam a ser aceites, com as mesmas assinaturas de agrupamento.

<a id="vérifications-locales-sans-compte-cloudflare"></a>

### Verificações locais sem conta Cloudflare

```sh
npm ci --prefix services/crash-relay/cloudflare
npm test --prefix services/crash-relay/cloudflare
```

O teste compila com Wrangler fixado e então usa o tempo real de execução `workerd` via Miniflare. LAPI GitHub simula-se: validação, recusa de corpos muito grandes, falhas/resunção, deduplicação após reinício, competição, limite por cliente e teto diário. Nenhum ticket real é criado.

<a id="activation-dans-ton-compte"></a>

### Activação na sua conta

1. Criar ou usar uma conta **Cloudflare Workers Free** e escolher o seu subdomínio `workers.dev`.
2. Permitir a implantação por um token O Cloudflare está limitado a Trabalhadores e Objetos Duráveis na conta. Manter token na system keyring e fornecê-lo temporariamente para Wrangler via `CLOUDFLARE_API_TOKEN`com `CLOUDFLARE_ACCOUNT_ID`. Não crie um arquivo de token local, `.env` ou `.dev.vars` Limpo. Nenhum token é exigido para os controles locais acima mencionados.
3. Lançar `npm run deploy --prefix services/crash-relay/cloudflare`. A configuração só cria o Trabalhador, seu limitador e o Objeto Durável SQLite disponível na oferta gratuita.
4. No painel Cloudflare, adicione a variável **secreto** `GITHUB_TOKEN` (encriptado), com Problemas: permissão de escrita em `OlivierLB/Galeata` Apenas. `GITHUB_REPOSITORY` já está configurado sem segredo. Até que token, o relé responde 503.
5. Verificar `/health` (presente configuração), então `/ready` : leitura GitHub autenticado sem criação de ticket, o resultado em cache de 15 minutos no Objeto Durável. Uma token revogada ou expirada em menos de 14 dias produz 503. A Lei Emitida na Redação não é comprovada por esta leitura; valida-a uma vez com um ticket de teste explícito. Se GitHub não fornece o cabeçalho de expiração, informar `GITHUB_TOKEN_EXPIRES_AT` (Data ISO) em variáveis Cloudflare. Sem uma data disponível, apenas a validade atual é verificada.
6. Salvar endereço `https://galeata-crashes.<compte>.workers.dev/crashes` em segredo GitHub `GALEATA_CRASH_ENDPOINT` (libertações) e **variável** Ações com o mesmo nome: `scripts/install-local.sh` a cama com `gh` para compilações locais, sem escrever em fontes. Continua sobrecarregado pela variável de ambiente de compilação. O cliente usa o Agente do Usuário Galeata explícito para clientes automatizados em `workers.dev`.

A implantação não é ativada pela compilação local. Requer a sua conta e sigilo GitHub Lado nublado. Resposta GitHub perdido após a criação de um ticket pode excepcionalmente produzir uma duplicata na recuperação; o problema do protocolo de criação não é estritamente ideal.

Referências: [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/), [SQLite Objetos Livres Duráveis](https://developers.cloudflare.com/durable-objects/platform/pricing/), [endereço workers.dev e User-Agent](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).

<a id="exploitation-automatisée-sans-abonnement-supplémentaire"></a>

## Operação automatizada sem assinatura adicional

A repository público usa padrão Linux runners GitHub Compartilhamentos e conta Cloudflare **Workers Free** existente. Não ativar Trabalhadores Pagado, corredor pago ou produto pago. Os limites livres permanecem aplicáveis.

In GitHub → Configurações → Segredos e variáveis → Ações, configure :

- `GALEATA_CRASH_ENDPOINT` : Endereço HTTPS terminando com `/crashes`, transmitido para a compilação de lançamento (ele tem precedência sobre o endereço padrão). Uma publicação de etiquetas falha se estiver faltando.
- `CLOUDFLARE_ACCOUNT_ID` : identificação apenas da conta de implantação.
- `CLOUDFLARE_API_TOKEN` : token dedicado à conta, direitos Trabalhadores Scripts Editar e Configurações de Conta Leia. Limita-o a esta conta e dá-lhe um prazo de validade. Não reutilizar uma chave global ou transmitir a token numa conversa.

Estes valores não são salvos nos arquivos rastreados. O endereço do relé torna-se necessariamente visível no binário distribuído. `GITHUB_TOKEN` permanece exclusivamente nos segredos do Trabalhador; o fluxo de trabalho de implantação não o substitui.

Fluxo de trabalho `Crash relay` testes PRs sem segredos, em seguida, implementa alterações para o relé em `main` Só depois dos testes. Um lançamento manual desde `main` permite reafectação. Chamadas diárias de controle `/ready` e falhas em caso de indisponibilidade, token ou quase expiração. Habilitar notificações pessoais GitHub Ações para receber falhas: GitHub → Configurações → Notificações → Ações. A execução planeada depende de GitHub ; podem ser retardadas e desactivadas após uma longa inactividade de repository Público.

Ocorrências alimentam o mesmo issue, mesmo fechado, sem reabrir automaticamente. Um alarme reúne as atualizações do medidor de intervalo de tempo, com uma retomada em caso de falha ou quota alcançada. Ele mantém o texto do assunto e só substitui o bloco do medidor. Os relatórios da Figura 2 são desduplicados por ID durante 30 dias (no máximo 100 000 identificadores). Relatórios antigos sem identificação podem contar seus retestes. O medidor indica, portanto, os relatórios recebidos, não um número garantido de acidentes separados. Nenhum relatório completo é mantido no Objeto Durável.

Durante a migração, as antigas assinaturas sem o número de questões permanecem deduzidas durante o seu período de validade; issue não é importada automaticamente. Resposta GitHub perdido após a criação pode excepcionalmente ainda produzir um duplicado.

Referências: [implantação GitHub Ações](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/), [Quotas de trabalhadores](https://developers.cloudflare.com/workers/platform/limits/), [Notificações Ações](https://docs.github.com/en/account-and-profile/managing-subscriptions-and-notifications-on-github/setting-up-notifications/configuring-notifications).

<a id="rapports-et-détection"></a>

## Relatórios e detecção

A aplicação deixa um marcador por processo e remove-o na saída normal. No próximo lançamento, os marcadores cujo processo desapareceu são examinados. As paradas solicitadas identificadas pelo seu sinal permanecem locais; outras tornam-se relatórios pendentes. Várias janelas activas não são consideradas falhas. Um desaparecimento sem sinal recuperável permanece classificado como fechamento anormal, sem afirmar conhecer a causa.

O relatório enriquecido (regimes 2 e 3) contém:

- Um identificador aleatório em relação à versão e ao commit de compilação.
- Linux, arquitetura, versão digital do kernel e tipo de exibição (Wayland/X11/desconhecido).
- Datas de início e último instante, duração da sessão e memória RSS em Kio.
- Os últimos 32 eventos técnicos: nome, data, duração, resultado e código de erro genérico autorizado.
- Para Rust panic: categoria (asserção, desembrulhamento, índice, excedência ou outro), arquivo fonte **da Galeata** relativa a repository, linha, coluna e máximo 32 símbolos de chamada Galeata.

Mensagens de pânico brutas, caminhos absolutos, nomes de usuário, nomes de máquina, argumentos de comando, conteúdo de arquivo e conversas são excluídos. A token O iniciador utilizado para distinguir os PID reutilizados permanece apenas no marcador local e é removido do relatório enviado.

Um instantâneo atômico é gravado a cada 15 segundos, bem como todos os erros técnicos. O pânico provoca captura imediata. A bateria depende dos símbolos disponíveis no binário e pode ser vazia na versão otimizada. A Figura 3 completa o instantâneo com o sinal fatal ou identificadores nativos disponíveis. Para um SIGKILL ou um corte sem diagnóstico recuperável, apenas o último instantâneo disponível é recuperável: o relatório não afirma saber a causa exata. Um pânico interceptado pela aplicação também é mantido em fechamento normal.

As remessas falhadas permanecem pendentes para o próximo lançamento (16 relatórios no máximo, 32 Kio comparados). A validação de relay reconstrói um objeto autorizado e recusa campos técnicos arbitrários. As razões mínimas antigas permanecem aceitas pelo relé.

Apenas uma resposta HTTP 204 do relé permite ao cliente excluir um relatório pendente. Os diagnósticos locais distinguem `crash.report_sent`, `crash.report_rejected` (HTTP 400 ou 413), `crash.report_deferred` (HTTP 429 ou 5xx) e `crash.report_failed` (transporte ou resposta inesperada), sem registar o endereço ou o corpo da resposta. Os testes comparam as operações nativas permitidas ao validador do relé e transmitem um relatório representativo do WebKit ao tempo real de execução do Trabalhador com GitHub simulado. Controle `/ready` verificar o acesso GitHub ; por si só não valida a compatibilidade dos relatórios emitidos pelo pedido.

Implantação [`services/crash-relay/server.mjs`](../../services/crash-relay/server.mjs) com o Node 24 atrás de um proxy HTTPS limitando a taxa e o tamanho das consultas. Fornecer `GITHUB_TOKEN_FILE` através do tronco do servidor e `GITHUB_REPOSITORY=OlivierLB/Galeata`. token deve ter o direito Emitido por escrito sobre isso apenas repository. Nunca está incluído na aplicação distribuída. O relé consolida relatórios com a mesma versão, a mesma compilação e a mesma assinatura de pânico (fonte, linha, pilha) por uma hora. Duas causas diferentes da mesma versão produzem dois tickets. A deduplicação está na memória e volta a zero se o relé reiniciar.

O relé padrão só ouve `127.0.0.1:8787`. `GET /health` retorna 204 se sua configuração estiver presente (isso não verifica os direitos de token ligado GitHub). Ele não requer nenhuma conta dos usuários. Nenhum relatório real é enviado pelos testes:API GitHub É simulado.

<a id="déploiement-préparé"></a>

## Implementação preparada

Arquivos [`galeata-crash-relay.service`](../../services/crash-relay/galeata-crash-relay.service) e [`nginx.conf.example`](../../services/crash-relay/nginx.conf.example) da `services/crash-relay/` fornecer uma base para um servidor Linux com o Node 24, nginx e systemd suportados `LoadCredentialEncrypted` e `%d` (sistema 252 ou posterior).

1. Copiar `services/crash-relay/server.mjs` e `services/crash-relay/core.mjs` abaixo `/opt/galeata-crash-relay/`, acessível para leitura pelo serviço.
2. Criar um segredo encriptado `/etc/credstore.encrypted/galeata-github-token` com `systemd-creds encrypt --name=github-token - /etc/credstore.encrypted/galeata-github-token`, token na entrada padrão do tronco do servidor. Não colocá- lo no histórico da shell ou no histórico da shell repository.
3. Instale a unidade systemd e então execute `systemctl daemon-reload` e `systemctl enable --now galeata-crash-relay`.
4. Adaptar os certificados de domínio e HTTPS do modelo nginx, em seguida, verificar `nginx -t` antes de recarregar. O modelo limita o fluxo e o tamanho da engrenagem; os acessos HTTP não são registrados.
5. Verificar `curl --fail http://127.0.0.1:8787/health`, em seguida, configurar o endereço de compilação pública abaixo. A criação de um primeiro ticket de teste real deve ser uma verificação explícita sobre o repository Escolhido.

Estes modelos não são executados automaticamente na estação de desenvolvimento. A hospedagem, o domínio e o tronco do servidor devem ser fornecidos para ativar o serviço.

Compilar a aplicação com `GALEATA_CRASH_ENDPOINT=https://votre-service/crashes` definido no ambiente de compilação Rust. A variável também deve ser transmitida ao recipiente se a compilação usar o Docker. Sem esta configuração, os relatórios permanecem locais; Nenhum envio é anunciado como bem sucedido. O relé é fornecido mas não é implantado por esta modificação.

Contrato GitHub : https://docs.github.com/en/rest/issues/issues#create-an-issue

Referências de implantação: [credenciais systemd](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#Credentials), [Limitação do fluxo Nginx](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html).
