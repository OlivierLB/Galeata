[English](../en/publication.md) · [Français](../fr/publication.md) · [Español](../es/publication.md) · [Português (Brasil)](publication.md) · [Deutsch](../de/publication.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="site-public"></a>

# Sítio Web público

O sítio público é gerado desde a repository e hospedado em GitHub Páginas no Endereço <https://olivierlb.github.io/Galeata/>. Apresenta Galeata, usar casos, documentação em cinco idiomas e notas de versões estáveis. Um feed RSS e um sitemap são gerados com o site.

<a id="activation-initiale"></a>

## Activação inicial

Nos parâmetros de repository GitHub, abrir **Páginas** e escolher **GitHub Ações** como fonte. Permitir implantações desde `main` Ambiente `github-pages`. Mesclar alterações para `main`, então execute o fluxo de trabalho **Sítio Web público** Se necessário. Nenhum domínio personalizado ou serviço pago é necessário.

<a id="publication-automatique"></a>

## Publicação automática

Workflow publica alterações no site `main`, lançamentos publicados, modificados ou excluídos e documentação após o sucesso wiki tradução e sincronização fluxo de trabalho. Os rascunhos e preversões estão excluídos. Download links apontam para a última versão estável. Workflow recupera todas as páginas de lançamento GitHub.

As capturas provêm do modo de prévia com os seus dados de demonstração; não são capturados dados do escritório do usuário. Eles são regenerados durante a publicação. Notas de versão mantêm sua língua original.

<a id="vérification-locale"></a>

## Verificação local

Executar `node scripts/capture-site.mjs`então `npm run site:build`O resultado está em `site-dist`Sem o arquivo de lançamento fornecido como argumento para o gerador, a lista está vazia; o link para lançamentos GitHub manter-se disponível. Os textos de apresentação estão em `site/messages.json`, com as mesmas chaves nas cinco línguas.

A publicação usa apenas corredores Linux padrão e GitHub Páginas repository Público oficial. Está desactivado em cópias privadas. Limites livres de GitHub manter-se aplicável. A publicação não garante a indexação por mecanismos de busca ou por um público.
<a id="référencement-et-mesure"></a>

## Referência e medição

As páginas de casos habituais visam pesquisas relacionadas com Claude Code em Linux, em uma interface Linux para Codex e a revista Git com um agente. Estes objectivos descrevem o produto; Nenhum volume ou ranking de pesquisa é assumido. Os títulos, descrições e conteúdos são específicos de cada página. Descrições documentais são automaticamente extraídas de guias.

Controles de publicação verificam títulos, descrições, títulos principais, links internos, URLs canônicas, variantes de linguagem e dados estruturados. Os dados descrevem o software, as páginas e sua linha Ariane, sem avisos ou notas inventadas. O site permanece estático HTML sem JavaScript d) serviço de análise de exposição ou pagamento.

Após a primeira publicação, adicione a propriedade com prefixo de URL `https://olivierlb.github.io/Galeata/` no Google Search Console. Colocar o código de validação HTML na variável GitHub Ações `SITE_GOOGLE_VERIFICATION`em seguida, reinicie o fluxo de trabalho. Enviar uma vez `https://olivierlb.github.io/Galeata/sitemap.xml`. O Mapa do Site é então atualizado automaticamente. O Console de Pesquisa permite visualizar impressões, cliques e problemas de indexação gratuitamente; Esses dados requerem consulta humana para decidir sobre desenvolvimentos editoriais.

Arquivo `robots.txt` gerado neste subdiretório não substitui o da raiz do domínio: os motores consultam `/robots.txt`A descoberta também é baseada em links públicos e no mapa do site enviado. Nenhum robô deve ser bloqueado no arquivo root para este caminho.

Referências: [variantes linguísticas](https://developers.google.com/search/docs/specialty/international/localized-versions), [URL da Canon](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) e [dados de software estruturados](https://developers.google.com/search/docs/appearance/structured-data/software-app).

<a id="visibilité-dans-les-réponses-des-ia"></a>

## Visibilidade nas respostas de AI

O site publica uma página de fatos e respostas por idioma, com âncoras estáveis, pré-requisitos, plataforma, licença e links para privacidade e verificação. A última versão estável vem de lançamentos GitHub, sem número copiado manualmente. Esta informação é visível tanto para visitantes como para robôs.

Cada página tem uma versão Markdown vinculada em seu HTML. Índices `llms.txt` o site e cada idioma apontam para essas exportações e fontes oficiais. Eles são gerados durante a publicação; os testes verificam seus destinos e consistência com os fatos apresentados. `llms.txt` é uma convenção proposta, sem garantia de uso por um motor ou citação. Os fundamentos de SEO e a qualidade de conteúdo permanecem essenciais.

Verificar arquivo `/robots.txt` na raiz do domínio e possíveis proteções de rede durante a ativação. Robôs de investigação `OAI-SearchBot` e `Claude-SearchBot` deve ser capaz de acessar o site para sua respectiva indexação. `GPTBot` e `ClaudeBot` são utilizados para outros fins, tais como formação: a sua autorização não é uma condição a ser adicionada para referência. Este projeto GitHub Páginas não alteram as regras do domínio root. O arquivo subdiretório é apenas informativo para estas regras.

Esta introdução não faz quaisquer chamadas a pagar ao AI. Facilita o acesso e a compreensão do conteúdo; Não força uma recomendação nem mede automaticamente todas as citações nos assistentes.

Fontes: [Robôs OpenAI](https://developers.openai.com/api/docs/bots), [Robôs antrópicos](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [funções AI Pesquisa no Google](https://developers.google.com/search/docs/appearance/ai-features) e [proposta](https://llmstxt.org/).
