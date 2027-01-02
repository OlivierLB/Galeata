[English](../en/translation.md) · [Français](../fr/translation.md) · [Español](../es/translation.md) · [Português (Brasil)](translation.md) · [Deutsch](../de/translation.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="traduction-de-la-documentation"></a>

# Tradução da documentação

Francês em `docs/fr/` é a fonte editável. As páginas de `docs/en/` são gerados automaticamente com Argos Translate Versões em espanhol (`docs/es/`), português brasileiro (`docs/pt-BR/`) e alemão (`docs/de/`) são geradas a partir do inglês. Todas as versões são publicadas no wiki. O README e o wiki priorizam o inglês, com link para o francês. O idioma da documentação é independente da configuração do aplicativo.

<a id="langue-de-lapplication"></a>

## Idioma do aplicativo

A interface usa inglês por padrão. Em Preferências gerais, Idioma permite selecionar English, Français, Español, Português (Brasil) ou Deutsch para todos os projetos do dispositivo, com exceções por domínio. Por exemplo: francês globalmente, inglês no Git. Um domínio segue o idioma global salvo se tiver uma exceção. Alterar o idioma global mantém as exceções. Dois botões permitem limpar as exceções ou redefinir tudo para inglês.

Mudanças se aplicam imediatamente e são sincronizadas entre janelas. Arquivos abertos, rascunhos, conversas e entradas de diálogos são preservados. Os menus internos do Monaco permanecem em inglês. Conteúdo do usuário, respostas de agentes, saídas de comandos e diagnósticos externos não são traduzidos. Eventos antigos registrados continuam legíveis no idioma original.

Os catálogos da interface são mantidos em `src/i18n/en/`, `src/i18n/fr/`, `src/i18n/es/`, `src/i18n/pt-BR/` e `src/i18n/de/`, organizados em dez domínios: geral, preferências, arquivos, editor, Git, agentes, planos, verificações, páginas e integrações. O inglês define as chaves tipadas; o francês usa as mesmas chaves e parâmetros. Use frases completas, parâmetros para dados variáveis e formatação adequada ao idioma para datas, números e plurais. Componentes compartilhados seguem o domínio chamador.

Para uma mensagem persistida no estado ou em um evento, armazene a referência de tradução e um fallback em inglês e traduza durante a renderização. Erros nativos usam um código estável e parâmetros em `src/i18n/errors.json` ; respostas de MCP mantêm um envelope de texto em inglês. Strings antigas e textos de usuários nunca servem como chaves de tradução. As preferências ficam armazenadas em `galeata:i18n`, incluindo versão, idioma global e exceções. Falhas ao salvar são sinalizadas; o idioma escolhido continua ativo na janela.

Verifique chaves, parâmetros e textos JSX com `npm run i18n:check`e depois execute testes unitários e cenários de navegador. O cenário `tests/ui/language.spec.ts` cobre inglês padrão, idiomas mistos, persistência, sincronização e preservação do conteúdo do editor. Cenários históricos selecionam explicitamente o francês.

<a id="fonctionnement-automatique"></a>

## Fluxo automatizado

Ligado `main`, qualquer alteração das fontes francesas, do glossário ou do gerador aciona o workflow `Documentation and wiki`. Também é possível executá-lo manualmente a partir de `main`. O workflow traduz somente fragmentos ausentes do cache, valida os documentos, commits o inglês e seu cache no repositório e publica o wiki na mesma execução. Não é necessário um segundo workflow acionado pelo commit do bot.

Esse workflow usa runners Linux padrão e gratuitos para repositórios que são públicos. Não precisa de uma chave de tradução para uma API , uma assinatura ou um computador pessoal ligado. O token emitido temporariamente pelo GitHub Actions serve apenas para commit os arquivos e publicar o wiki. Uma regra de proteção de branch protegendo `main` que proíba commits do bot pode impedir a salvamento. A falha aparece no Actions, sem publicar uma versão parcialmente traduzida.

Os modelos francês–inglês 1.9, inglês–espanhol 1.0, inglês–português 1.9 e inglês–alemão 1.3 são baixados do Argos e verificados por SHA-256 antes da instalação em cache isolado. Traduções automáticas para português são adaptadas à terminologia brasileira nos catálogos da interface. As dependências têm versões fixadas em `scripts/requirements-docs.txt`. O modelo roda na CPU. O texto não é enviado a uma API remota; apenas o download inicial das dependências e do modelo exige acesso à rede.

<a id="modifier-ou-ajouter-une-page"></a>

## Editar ou adicionar uma página

1. Edite a página em `docs/fr/`. Para uma nova página, escolha um nome técnico estável e adicione links ao sumário.
2. Iniciar cada página com a navegação do idioma, substituindo o nome do arquivo:

```md
[English](../en/example.md) · [Français](example.md) · [Español](../es/example.md) · [Português (Brasil)](../pt-BR/example.md) · [Deutsch](../de/example.md)
```

3. Preserve os comandos, caminhos, identificadores e rótulos exatos dos botões entre crases. Textos entre aspas francesas também são preservados.
4. Verificar as fontes com `npm run docs:check`. Antes do commit, regenerar as quatro línguas com `npm run docs:translate` e incluir guias e seus esconderijos. A CI da pull requests verifica todas as traduções com `npm run docs:check-translations`, sem baixar um modelo. Traduções desatualizadas bloqueiam contribuições. O workflow de publicação verifica novamente a geração após a integração.

Para corrigir um termo traduzido, edite o glossário em `docs/translation.json`, depois gere os guias novamente. Para corrigir uma frase, adicione o trecho original exato e sua tradução a `docs/reviewed-translations.json` no idioma de destino. As correções revisadas têm prioridade sobre a tradução automática. Se o texto original mudar, a correção deixa de se aplicar. Não edite diretamente os guias gerados nem os arquivos de cache.

<a id="générer-et-vérifier-en-local"></a>

## Gerar e verificar localmente

Com Python 3.11 e curl, crie um ambiente dedicado:

```sh
python3.11 -m venv .venv-docs
. .venv-docs/bin/activate
python -m pip install --no-deps -r scripts/requirements-docs.txt
npm run docs:translate
npm run docs:check
npm run docs:check-translations
python -m unittest discover -s tests -p 'test_translate_docs.py' -v
```

`scripts/requirements-docs.txt` fixa as versões de todas as dependências, inclusive as indiretas. A opção `--no-deps` instala exatamente estas versões. É necessário, porque `argostranslate` 1.11.0 exige `stanza` 1.10.1, que é vulnerável (CVE-2026-54499). Ver [Dependabot](dependabot.md#écarts-de-dépendances-imposés).

A primeira geração instala um modelo de aproximadamente 67 MB. Seu cache fica em `~/.cache/galeata-docs`, configurável com `GALEATA_DOCS_CACHE`. O ambiente Python e os modelos não são versionados. O cache de fragmentos traduzidos é versionado para não retraduzir textos inalterados em outras máquinas ou execuções. Remover uma fonte remove sua tradução na próxima geração.

`docs:check-translations` funciona sem Argos nem acesso à rede quando as traduções estão atualizadas. Compara os documentos e o cache esperados com as fontes, detectando alterações manuais no inglês.

<a id="contrôles-et-limites"></a>

## Verificações e limitações

O gerador protege blocos de código, código inline, destinos de links, imagens e tags HTML. As verificações conferem arquivos vinculados, âncoras locais e correspondência entre páginas. Páginas em inglês mantêm âncoras francesas explícitas para links entre guias. O wiki recebe dois conjuntos distintos de páginas, navegação por idioma e redirecionamentos das antigas páginas francesas. Páginas do wiki mantidas manualmente são preservadas.

A tradução automática não garante precisão semântica. Revise cuidadosamente as instruções de segurança e resumos de licenças antes de confiar neles; o texto oficial de [LICENÇA](../../LICENSE) prevalece. Fragmentos separados por elementos técnicos podem perder o contexto. Imagens e eventuais textos incorporados não são traduzidos.

<a id="attribution-du-modèle"></a>

## Atribuição do modelo

Argos Translate é um software sob licença MIT. O modelo francês–inglês empacotado deriva do modelo OPUS-MT sob CC BY 4.0: Jörg Tiedemann e Santhosh Thottingal, « OPUS-MT — Building open translation services for the World », EAMT 2020. Traduções são geradas a partir das fontes francesas de Galeata ; o modelo é usado sem modificação.

Fontes: [Argos Translate](https://github.com/argosopentech/argos-translate), [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT), [Licença CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [faturamento GitHub Ações](https://docs.github.com/en/actions/concepts/billing-and-usage).
