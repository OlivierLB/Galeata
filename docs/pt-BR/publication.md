[English](../en/publication.md) · [Français](../fr/publication.md) · [Español](../es/publication.md) · [Português (Brasil)](publication.md) · [Deutsch](../de/publication.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="site-public"></a>

# Sítio Web público

O site público é gerado a partir do repositório e hospedado em GitHub Pages em <https://olivierlb.github.io/Galeata/>. Apresenta Galeata, casos de uso, documentação em cinco idiomas e notas de versões estáveis. O site inclui um feed RSS e um sitemap gerados.

<a id="activation-initiale"></a>

## Activação inicial

Nas configurações do repositório GitHub, abrir **Páginas** e escolher **GitHub Ações** como fonte. Permita implantações a partir de `main` no ambiente `github-pages`. Mesclar alterações para `main`, então execute o fluxo de trabalho **Sítio Web público** se necessário. Não exige domínio próprio nem serviço pago.

<a id="publication-automatique"></a>

## Publicação automática

O workflow publica alterações do site em `main`, versões publicadas, editadas ou excluídas, e documentação após o sucesso do workflow de tradução e sincronização do wiki. Rascunhos e pré-releases são excluídos. Links de download apontam para a última versão estável. O workflow busca todas as páginas de versões no GitHub.

Capturas de tela vêm do modo de prévia com dados de demonstração; nenhum dado da área de trabalho do usuário é capturado. São regeneradas durante a publicação. As notas de versão preservam o idioma original.

<a id="vérification-locale"></a>

## Verificação local

Executar `node scripts/capture-site.mjs`, depois `npm run site:build`O resultado está em `site-dist`. Sem um arquivo de versões passado ao gerador, a lista fica vazia; o link para as versões do GitHub continua disponível. O texto introdutório está em `site/messages.json`, com as mesmas chaves nas cinco línguas.

A publicação usa apenas corredores Linux padrão e GitHub Pages do repositório oficialmente público. A publicação fica desativada em cópias privadas. Os limites do plano gratuito do GitHub manter-se aplicável. A publicação não garante a indexação pelos motores de busca nem pelo público.
<a id="référencement-et-mesure"></a>

## Visibilidade em buscas e medição

Páginas de casos de uso visam buscas por Claude Code no Linux, uma interface Linux para Codex e revisão Git assistida por agentes. Esses objetivos descrevem o produto; não presumem volumes de pesquisa nem posições. Títulos, descrições e conteúdos são únicos em cada página. As descrições da documentação são extraídas automaticamente dos guias.

As verificações de publicação validam títulos, descrições, títulos principais, links internos, URLs canônicas, variantes de idioma e dados estruturados. Os dados estruturados descrevem o software, páginas e navegação hierárquica, sem avaliações ou classificações inventadas. O site continua em HTML estático, sem JavaScript para renderização nem serviço de análise pago.

Após a primeira publicação, adicione a propriedade de prefixo de URL `https://olivierlb.github.io/Galeata/` no Google Search Console. Insira o código de verificação HTML na variável GitHub Ações `SITE_GOOGLE_VERIFICATION`e execute novamente o workflow. Envie uma vez `https://olivierlb.github.io/Galeata/sitemap.xml`. O sitemap passa a ser atualizado automaticamente. O Search Console fornece impressões, cliques e indexação issues sem custo; essas informações exigem revisão humana para orientar mudanças no conteúdo.

Arquivo `robots.txt` gerado nesse subdiretório não substitui o arquivo na raiz do domínio: os mecanismos de busca usam `/robots.txt`. A descoberta também depende de links públicos e do sitemap enviado. O arquivo raiz não deve bloquear rastreadores nesse caminho.

Referências: [variantes linguísticas](https://developers.google.com/search/docs/specialty/international/localized-versions), [URLs canônicas](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) e [Dados estruturados do software](https://developers.google.com/search/docs/appearance/structured-data/software-app).

<a id="visibilité-dans-les-réponses-des-ia"></a>

## Visibilidade nas respostas de AI

O site publica uma página de fatos e respostas para cada idioma, com âncoras estáveis, requisitos, plataforma, licença e links para detalhes de privacidade e validação. A última versão estável vem das versões no GitHub, sem copiar manualmente um número de versão. Essas informações são visíveis tanto para visitantes quanto para rastreadores.

Cada página tem uma versão Markdown vinculada ao HTML. Os índices `llms.txt` do site e de cada idioma apontam para essas exportações e fontes oficiais. São gerados durante a publicação. Os testes verificam destinos e consistência com os fatos exibidos. `llms.txt` é uma convenção proposta, sem garantia de uso por mecanismos de busca nem de citação do site. Os fundamentos de SEO e a qualidade do conteúdo continuam essenciais.

Verifique o arquivo `/robots.txt` na raiz do domínio e quaisquer proteções de rede durante a ativação. Os rastreadores de busca `OAI-SearchBot` e `Claude-SearchBot` devem poder acessar o site para seus respectivos índices. `GPTBot` e `ClaudeBot` têm finalidades diferentes, incluindo treinamento. Permiti-los não é obrigatório para indexação de busca. Este projeto GitHub Pages não altera regras na raiz do domínio. O arquivo do subdiretório é apenas informativo em relação a essas regras.

Essa configuração não faz chamadas pagas a AI. Facilita o acesso e a compreensão do conteúdo, mas não pode forçar recomendações nem medir automaticamente todas as citações de assistentes.

Fontes: [Rastreadores da OpenAI](https://developers.openai.com/api/docs/bots), [Rastreadores da Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [funcionalidades AI na Pesquisa Google](https://developers.google.com/search/docs/appearance/ai-features) e [Proposta llms.txt](https://llmstxt.org/).
