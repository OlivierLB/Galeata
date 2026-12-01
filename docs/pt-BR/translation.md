[English](../en/translation.md) · [Français](../fr/translation.md) · [Español](../es/translation.md) · [Português (Brasil)](translation.md) · [Deutsch](../de/translation.md)

> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.

<a id="traduction-de-la-documentation"></a>

# Tradução da documentação

Francês em `docs/fr/` é a fonte editável. Páginas de `docs/en/` são gerados automaticamente com Argos TranslateVersões em espanhol (`docs/es/`), Português do Brasil (`docs/pt-BR/`) e alemão (`docs/de/`) são então gerados a partir do inglês. Todos são publicados na wiki. O README e o wiki apresentam o inglês como prioridade, com um link para o francês. A linguagem da documentação é independente da configuração da aplicação.

<a id="langue-de-lapplication"></a>

## Língua do pedido

A interface começa em inglês. Em preferências gerais, a seção Idioma permite que você escolha Inglês, Francês, Español, Português (Brasil) ou Deutsch para todos os projetos de post, em seguida, uma exceção para cada campo. Por exemplo: global French, Git in English. Um domínio segue a linguagem global desde que não sejam definidas exceções. Alterar a linguagem geral mantém as exceções; Dois botões removem as exceções ou restauram tudo em inglês.

As alterações aplicam-se imediatamente e sincronizam entre as janelas. Abrir arquivos, rascunhos, conversas e entradas de diálogo são mantidos. Os menus internos de Mônaco permanecem em inglês. O conteúdo do usuário, respostas do agente, saídas de ordem e diagnósticos externos não são traduzidos. Antigos eventos registrados permanecem legíveis em sua língua original.

Os catálogos de interface são mantidos em `src/i18n/en/`, `src/i18n/fr/`, `src/i18n/es/`, `src/i18n/pt-BR/` e `src/i18n/de/`, separados em dez domínios: geral, preferências, arquivos, editor, Git, agentes, planos, controles, páginas e integrações. O inglês define as teclas digitadas; o francês usa as mesmas chaves e parâmetros. Use frases completas, parâmetros para dados variáveis e treinadores de idiomas para datas, números e plurales. Componentes comuns seguem o domínio chamado.

Para uma mensagem mantida em um estado ou evento, salve uma referência de tradução e um texto em inglês de backup e, em seguida, traduza para a renderização. Erros nativos usam código e parâmetros estáveis em `src/i18n/errors.json` ; as respostas MCP Mantenha um envelope de texto em inglês. Textos antigos e textos de usuário nunca são usados como chaves de tradução. Preferências são armazenadas em `galeata:i18n`com uma versão, linguagem geral e exceções. Um backup impossível é relatado; a escolha permanece ativa na janela.

Verifique as teclas, configurações e textos JSX com `npm run i18n:check`, em seguida, testes unitários e caminhos do navegador. O cenário `tests/ui/language.spec.ts` cobre o inglês por padrão, idiomas mistos, persistência, sincronização e preservação do conteúdo da editora. Cenários históricos usam explicitamente uma configuração francesa.

<a id="fonctionnement-automatique"></a>

## Operação automática

Ligado `main`, cada modificação de fontes francesas, glossário ou gerador lança fluxo de trabalho `Documentation and wiki`. O lançamento manual também é possível desde `main`. Workflow só traduz fragmentos ausentes do cache, controles de documentos, registros em inglês e seu cache no repository, em seguida, publicar o wiki na mesma execução. Nenhum segundo fluxo de trabalho desencadeado pela commit O bot é necessário.

Esta operação usa corredores Linux padrão livres para repositories Público. Não requer uma chave para API Sem assinatura, sem computador pessoal ligado. A token Temporário GitHub As ações existentes só são usadas para salvar arquivos e publicar o wiki. Uma regra de protecção `main` que estabelece a commits do bot pode bloquear esta escrita: falha será visível em Ações, sem publicar uma versão parcialmente traduzida.

Os modelos francês-inglês 1.9, inglês-espanhol 1.0, inglês-português 1.9 e inglês-alemão 1.3 são baixados de Argos e verificados pela SHA-256 antes da instalação em um cache isolado. O português automático está adaptado aos termos brasileiros nos catálogos de interface. As dependências estão presas `scripts/requirements-docs.txt`. O modelo usa a CPU. Os textos não são enviados para API remoto; somente o download inicial de dependências e modelo requer a rede.

<a id="modifier-ou-ajouter-une-page"></a>

## Editar ou adicionar uma página

1. Editar página em `docs/fr/`. Para uma nova página, escolha um nome técnico estável e adicione os links no resumo.
2. Iniciar cada página com a navegação do idioma, substituindo o nome do arquivo:

```md
[English](../en/example.md) · [Français](example.md) · [Español](../es/example.md) · [Português (Brasil)](../pt-BR/example.md) · [Deutsch](../de/example.md)
```

3. Mantenha os comandos, caminhos, identificadores e nomes exatos dos botões entre acentos graves. Os textos das aspas francesas também são preservados.
4. Verificar as fontes com `npm run docs:check`. Antes commit, regenerar as quatro línguas com `npm run docs:translate` e incluir guias e seus esconderijos. A CI da pull requests verifica todas as traduções com `npm run docs:check-translations`, sem baixar um modelo; uma tradução desatualizada bloqueia a contribuição. O fluxo de trabalho de publicação novamente verifica a geração após a integração.

Para corrigir um termo traduzido, emendar o glossário em `docs/translation.json`Regenerar. Os itens `terms` substituir os termos exatos; entradas `phrases` Corrigir fragmentos completos. Não alterar as páginas em inglês diretamente ou `docs/translation-cache.json`.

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

`scripts/requirements-docs.txt` congela todas as dependências, incluindo as dependências indirectas. Opção `--no-deps` instala exatamente estas versões. É necessário porque `argostranslate` 1.11.0 exige `stanza` 1.10.1, que é vulnerável (CVE-2026-54499). Ver [Dependabot](dependabot.md#écarts-de-dépendances-imposés).

A primeira geração instala um modelo de cerca de 67 MB. O esconderijo dele está dentro. `~/.cache/galeata-docs`, editável com `GALEATA_DOCS_CACHE`. Ambiente Python e modelos permanecem fora dos arquivos rastreados. Segue-se o cache dos fragmentos traduzidos para evitar refazer o texto inalterado entre duas máquinas ou execuções. Excluir uma fonte remove sua tradução na próxima geração.

`docs:check-translations` funciona sem Argos ou rede quando as traduções estão atualizadas. Compara os documentos e cache esperados das fontes; Uma mudança manual do inglês é detectada.

<a id="contrôles-et-limites"></a>

## Controles e limites

O gerador protege blocos de código, código online, destinos de links, imagens e tags HTML. Verifica arquivos direcionados, âncoras locais e correspondência de página. As páginas em inglês conservam âncoras francesas explícitas para ligações entre guias. O wiki recebe dois conjuntos de páginas separadas, uma navegação linguística e referências das antigas páginas francesas. Páginas manuais wiki são mantidas.

Tradução de máquina não garante fidelidade de significado. Reveja, em especial, as instruções de segurança e os resumos das licenças antes de se orgulhar; o texto oficial [LICENÇA](../../LICENSE) É verdade. Fragmentos separados por elementos técnicos podem não ter contexto. As imagens e seu possível texto não são traduzidos.

<a id="attribution-du-modèle"></a>

## Atribuição do modelo

Argos Translate é um software licenciado pelo MIT. O modelo embalado inglês-francês é derivado do modelo licenciado CC BY 4.0 OPUS-MT: Jörg Tiedemann e Santhosh Shottingal, « OPUS-MT — Building open translation services for the World »EAMT 2020. As traduções são geradas a partir de fontes francesas Galeata ; o modelo é usado sem modificação.

Fontes: [Argos Translate](https://github.com/argosopentech/argos-translate), [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT), [Licença CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [faturamento GitHub Ações](https://docs.github.com/en/actions/concepts/billing-and-usage).
